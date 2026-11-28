BaseAccount (names, username, password, photo, created at)
                    ^
                    |
                    |
                    |
                    |
-------------------- --------------------------
|                                              |
|                                              |
|                                              |
|                                              |
ManagerAccount                                 WorkerAccount
role: manager                                  role: worker
                                               position?: string