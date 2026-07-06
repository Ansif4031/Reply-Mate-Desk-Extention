# Authentication Architecture

## Chrome Identity API vs. Local Mock

The extension implements browser identity integration with automatic mock fallbacks:

```
                  +-----------------------------------+
                  |        User triggers Login        |
                  +-----------------+-----------------+
                                    |
                        Is chrome.identity available?
                                    |
                    +---------------+---------------+
                    | YES                           | NO
                    v                               v
      +-------------+-------------+   +-------------+-------------+
      | call chrome.identity.     |   | generate mock session data |
      | getAuthToken()            |   | using alex.mercer profile  |
      +-------------+-------------+   +-------------+-------------+
                    |                               |
          Did authorization succeed?                 |
                    |                               |
            +-------+-------+                       |
            | YES           | NO                    |
            v               v                       |
      +-----+-----+   +-----+-----+                 |
      | Fetch profile|   | Fallback to|                 |
      | from google |   | mock auth |                 |
      +-----+-----+   +-----+-----+                 |
            |               |                       |
            v               v                       v
      +-----+---------------+-----------------------+-----+
      |           Save session to chrome.storage            |
      |         Update React AuthContext State            |
      +---------------------------------------------------+
```

## Session Lifecycle

### Storage Schema
The logged-in session is cached in `chrome.storage.local` (key: `reply_mate_session`):
```json
{
  "token": "google-oauth-access-token-or-mock-string",
  "user": {
    "id": "google-user-sub-id",
    "email": "user@gmail.com",
    "name": "User Name",
    "picture": "https://lh3.googleusercontent.com/.../photo.jpg"
  },
  "expiresAt": 1719842400000,
  "isMock": false
}
```

### Expiry Handling
Upon popup launch, `AuthContext` retrieves the stored session and checks if `Date.now() >= expiresAt`. If the session has expired, it is removed from storage, forcing the user to re-authenticate.

### Logout Flow
1. Removes authorization token cache from Chrome via `chrome.identity.removeCachedAuthToken`.
2. Clears the session object from `chrome.storage.local`.
3. Sets `session` state to `null` in the global `AuthContext` object.
