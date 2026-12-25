# Services Layer

Tầng chứa **pure business logic** tách biệt khỏi Express (`req`/`res`).

Dự kiến triển khai ở các bước tiếp theo:
- `auth.service.ts` — Register, Login, Refresh Token Rotation, Logout
- `workspace.service.ts` — CRUD Workspace & quản lý thành viên (RBAC)
- `project.service.ts` — CRUD Project, Columns & tải board tối ưu
- `task.service.ts` — CRUD Task, di chuyển bằng Fractional Indexing & phát sự kiện Socket.io
- `comment.service.ts` — Thêm/xem comment & ghi `ActivityLog`
