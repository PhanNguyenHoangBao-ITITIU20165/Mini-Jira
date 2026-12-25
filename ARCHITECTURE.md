# Mini-Jira — Kiến trúc hệ thống

Tài liệu mô tả kiến trúc tổng thể cho dự án **Mini-Jira / Real-time Kanban Workspace** (Monorepo: `apps/api` + `apps/web` + PostgreSQL).

## 1. Tổng quan công nghệ

- **Frontend (`apps/web`)**: React 18, Vite, TypeScript, Tailwind CSS, Zustand, `@dnd-kit`, Axios, `socket.io-client`.
- **Backend (`apps/api`)**: Node.js, Express 4, TypeScript, Prisma ORM 6, Socket.io 4, Zod, JWT (`HttpOnly` cookies), bcryptjs.
- **Database**: PostgreSQL 16 (Docker Compose).

---

## 2. Sơ đồ ERD (Database Schema)

```mermaid
erDiagram
    User ||--o{ Workspace : owns
    User ||--o{ WorkspaceMember : joins
    Workspace ||--o{ WorkspaceMember : has
    Workspace ||--o{ Project : contains
    Project ||--o{ Column : has
    Project ||--o{ Task : contains
    Column ||--o{ Task : groups
    User ||--o{ Task : "assigned to (nullable)"
    User ||--o{ Task : reports
    Task ||--o{ Comment : has
    User ||--o{ Comment : authors
    Project ||--o{ ActivityLog : tracks
    Task ||--o{ ActivityLog : "logs (nullable)"
    User ||--o{ ActivityLog : performs
    User ||--o{ RefreshToken : holds

    User {
        string id PK
        string email UK
        string name
        string avatarUrl "nullable"
        string passwordHash
        datetime createdAt
        datetime updatedAt
    }

    RefreshToken {
        string id PK
        string tokenHash UK
        string userId FK
        datetime expiresAt
        datetime revokedAt "nullable"
        datetime createdAt
    }

    Workspace {
        string id PK
        string name
        string slug UK
        string ownerId FK
        datetime createdAt
    }

    WorkspaceMember {
        string id PK
        string workspaceId FK
        string userId FK
        enum role "ADMIN | MEMBER | VIEWER"
        datetime joinedAt
    }

    Project {
        string id PK
        string workspaceId FK
        string key "unique per workspace"
        string name
        string description "nullable"
        datetime createdAt
    }

    Column {
        string id PK
        string projectId FK
        string title
        float position
    }

    Task {
        string id PK
        string columnId FK
        string projectId FK
        string assigneeId FK "nullable"
        string reporterId FK
        string title
        string description "nullable"
        enum priority "LOW | MEDIUM | HIGH | URGENT"
        float position "fractional indexing"
        datetime dueDate "nullable"
        datetime createdAt
        datetime updatedAt
    }

    Comment {
        string id PK
        string taskId FK
        string authorId FK
        string content
        datetime createdAt
    }

    ActivityLog {
        string id PK
        string projectId FK
        string taskId FK "nullable"
        string userId FK
        string action
        json metadata
        datetime createdAt
    }
```

### Điểm nhấn tối ưu truy vấn
- **Fractional Indexing (`position: Float`)** trên `Column` và `Task`: Khi kéo thả task giữa hai phần tử có `position` lần lượt là `1000` và `2000`, server chỉ cần cập nhật task đó thành `1500` (**O(1)** write thay vì re-index toàn bộ cột). Khi khoảng cách `< 0.0001`, server sẽ rebalance riêng cột đó trong một transaction.
- **Composite Index** trên `Task([columnId, position])` và `Task([projectId, columnId, position])` để tải toàn bộ board nhanh theo thứ tự mà không cần sort trên memory.

---

## 3. Luồng xác thực Access Token & Refresh Token

Access Token (sống ngắn, mặc định `15m`) và Refresh Token (sống dài, mặc định `7d`) đều được lưu trong **`HttpOnly`, `SameSite=Lax` cookie** (`Secure=true` ở production) nhằm giảm rủi ro XSS. `RefreshToken` được **hash (SHA-256)** trước khi lưu DB và áp dụng **Rotation** mỗi lần làm mới.

```mermaid
sequenceDiagram
    actor U as User
    participant W as React Web (Axios)
    participant A as Express API
    participant DB as PostgreSQL

    U->>W: Submit login (email, password)
    W->>A: POST /api/v1/auth/login
    A->>DB: Verify User & bcrypt passwordHash
    A->>DB: Insert RefreshToken (tokenHash, expiresAt)
    A-->>W: 200 OK + Set-Cookie(accessToken, refreshToken) [HttpOnly]

    Note over W,A: Access Token hết hạn (401)
    W->>A: GET /api/v1/projects/ENG/board
    A-->>W: 401 Unauthorized (TOKEN_EXPIRED)

    Note over W: Axios Interceptor xếp hàng các request song song
    W->>A: POST /api/v1/auth/refresh (kèm refreshToken cookie)
    A->>DB: Tìm tokenHash chưa revoke & chưa hết hạn
    alt Token hợp lệ
        A->>DB: Revoke token cũ & tạo token mới (Rotation)
        A-->>W: 200 OK + Set-Cookie(accessToken mới, refreshToken mới)
        W->>A: Replay request gốc (và queue đang chờ)
        A-->>W: 200 OK (Board data)
    else Token không hợp lệ / bị reuse
        A->>DB: Thu hồi toàn bộ refresh token của user
        A-->>W: 401 Unauthorized (xóa cookies)
        W-->>U: Chuyển hướng về trang Login
    end
```

---

## 4. Quy ước sự kiện WebSocket (Socket.io)

### Kết nối & Rooms
- Client kết nối tới `VITE_SOCKET_URL` với `withCredentials: true` để trình duyệt tự đính kèm cookie `accessToken`.
- Server xác thực JWT trong `io.use(...)` trước khi chấp nhận kết nối.
- Mỗi dự án tương ứng một **room**: `project:<projectId>`.
  - Client emit `project:join` (`{ projectId }`) — server kiểm tra quyền `WorkspaceMember` rồi mới `socket.join("project:<projectId>")`.
  - Client emit `project:leave` (`{ projectId }`) khi rời board.

### Danh sách sự kiện Server -> Client

| Event | Khi nào phát | Payload tối thiểu |
| :--- | :--- | :--- |
| `task:created` | Tạo task mới trong project | `{ projectId, task, actorId, timestamp }` |
| `task:moved` | Kéo thả task sang cột/vị trí mới | `{ projectId, taskId, fromColumnId, toColumnId, position, actorId, timestamp }` |
| `task:updated` | Sửa title, description, priority, assignee, dueDate | `{ projectId, task, actorId, timestamp }` |
| `comment:added` | Thêm bình luận mới vào task | `{ projectId, taskId, comment, actorId, timestamp }` |

### Nguyên tắc đồng bộ UI
- Sử dụng **Optimistic Update** ở client khi kéo thả task để đạt cảm giác tức thì.
- Mọi sự kiện đều mang `actorId` và `timestamp` (ISO string) để client bỏ qua echo trùng lặp hoặc reconcile nếu có xung đột từ người dùng khác.
