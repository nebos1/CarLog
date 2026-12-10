## CarLog account structure

Manager and worker accounts both extend `BaseAccount`. A `?` marks an optional field.

```text
              BaseAccount
                     ├─ firstName
                     ├─ secondName?
                     ├─ lastName
                     ├─ username
                     ├─ password
                     ├─ phone
                     ├─ photo?
                     └─ createdAt
                          │
             ┌────────────┴───────────────┐
             │                            │
       ManagerAccount                WorkerAccount
                └─role = "manager"           ├─role = "worker"
                                             └─position?: string
```

Shared fields are defined once in `BaseAccount`. Fields specific to a role belong in `ManagerAccount` or `WorkerAccount`.
