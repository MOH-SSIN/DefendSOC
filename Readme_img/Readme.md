- GET /api/v1/friends -> Active accepted roster
- GET /api/v1/friends/requests -> All pending requests (inbound & outbound)
- DELETE /api/v1/friends/:friendshipId (and legacy alias POST /friend-request-delete/:friendshipId)

1. Master System Pipeline (All Layers Connected)
![alt text](ChatGateway-Notification-Architecture.png)

2. Flow 1 — Send Friend Request (POST /api/v1/friends/requests)
![alt text](send-request.png)

3. Flows 2 & 3 — Respond to Request (PATCH /api/v1/friends/requests/respond)
![alt text](respond-request.png)

4. Flows 4 & 5 — Cancel Request or Remove Friend (DELETE /api/v1/friends/:friendshipId)
![alt text](cancel-request.png)

---


1. Master Real-Time & Chat System Pipeline (All Layers Connected)
![alt text](realtime-chat.png)

2. Flow 1 — Open Global or Workspace DM (GET /api/v1/chat/dm-chat-channel)
![alt text](global-dm-workspace.png)

3. Flow 2 — Fetch Paginated Channel History (GET /api/v1/chat/channels/:channelId/messages)
![alt text](paginated-channel.png)

4. Flow 3 — Send Real-Time Message (WS: send_message)
![alt text](send-massage.png)

5. Flow 4 — Real-Time Typing Indicators (WS: typing_start & typing_stop)
![alt text](typing-indicator.png)

6. Flow 5 — Socket Connection, Multi-Tab Sessions & Presence Engine
![alt text](socketconnecti-Mtabs.png)

```
Trigger / Route,Guard & DTO,Handler,Prisma / RAM Operation,Target Room / Output
GET /api/v1/chat/dm-chat-channel,"JwtAuthGuard, ParseUUIDPipe",ChatController.getDmChatChannel,Verifies ACCEPTED friendship (Global) or finds/creates DIRECT channel (Workspace) + loads 30 messages.,"{ channelId, messages }"
GET /api/v1/chat/channels/:id/messages,"JwtAuthGuard, ParseUUIDPipe, ParseIntPipe",ChatController.getChannelMessages,"Checks ChannelMember access, fetches paginated Message rows with cursor.","{ success: true, data }"
WS: send_message,"wsJwtGuard, SendMessageInChannelDto",ChatGateway.handleSendMessage,"Checks membership & !isMuted, creates Message, emits NOTIFICATION_DISPATCH for DMs.",channel_{id} → message.sent
WS: typing_start / typing_stop,"wsJwtGuard, TypingIndicatorDto",ChatGateway.handleTypingStart/Stop,Verifies client.rooms.has('channel_' + id) in RAM.,channel_{id} (excl. sender) → typing_indicator
WS: online_users_list,wsJwtGuard,ChatGateway.handleGetOnlineUsers,Filters up to 200 IDs against activeSessions RAM Map.,Returns { onlineUserIds }
@OnEvent('channel.created'),Internal EventEmitter2,ChatGateway.handleDynamicRoomJoin,Binds all active tabs of userIds into the new channel room.,user_{id} → socketsJoin('channel_' + id)
@OnEvent('friendship.removed'),Internal EventEmitter2,ChatGateway.handleFriendshipRemoved,Evicts all active tabs from the deleted DM room & notifies UI.,user_{id} → socketsLeave + friendship.removed
```

Layer 4: Frontend Real-Time & Direct Messaging Integration (apps/frontend/src/), wired directly to the exact NestJS routes, DTOs, and Socket.IO events we just hardened in FriendshipsController, ChatController, and ChatGateway.
```
Layer 4 Architecture (React + Socket.IO Client)
 ├── 1. src/contexts/SocketContext.tsx       ── Global WSS connection, presence Set, Bell notifications & event bridge
 ├── 2. src/features/global/dm/types/dm.types.ts
 ├── 3. src/features/global/dm/services/dm.service.ts  ── Typed REST client + cursor pagination
 ├── 4. src/features/global/dm/components/DirectChatPane.tsx ── Live chat, cursor history & debounced typing
 └── 5. src/features/global/dm/pages/DMPage.tsx ── Roster/Pending tabs, Bell sync & auto-evict on unfriend
```


- Flow 1: User A Sends a Friend Request to User B
  ![alt text](addFriendPipeline.png)

- User B Responds to Friend Request (Accept or Reject)
  ![alt text](respondToFriend.png)

- Flow 3: Cancel Outbound Request or Remove Accepted Friend
  ![alt text](cancelOrRemove.png)

- Flow 3: Cancel Outbound Request or Remove Accepted Friend
  ![alt text](cancelOrRemove.png)

A. Routes
- **GET /api/v1/friends**
- **GET /api/v1/friends/requests**
- **POST /api/v1/friends/requests**
- **POST /api/v1/friends/friend-request-respond**
- **POST /api/v1/friends/friend-request-delete/:friendshipId**

B. Internal Events (EventEmitter2) $\rightarrow$ WebSocket Bridge (ChatGateway)
- **notification.created**
  -> FriendshipsService -> `notification.new` -> user_${targetUserId} -> Prepends notification to Bell & increments unread badge.
- **notification.removed**
  -> FriendshipsService -> `notification.removed` -> user_${targetUserId} -> Filters out canceled invite from Bell state immediately.
- **friendship.changed**
  -> FriendshipsService -> `friendship.changed` -> "user_${A}, user_${B}" -> Dispatches `defendsoc:friends-updated` → refreshes /friends-dms.
- **friendship.removed**
  -> FriendshipsService -> `friendship.removed` -> "user_${A}, user_${B}" -> Evicts sockets from channel_${id} + refreshes roster/closes chat.
- **channel.created**
  -> FriendshipsService -> (Server-side room join) -> "user_${A}, user_${B}" -> Joins all open tabs of User A & B into channel_${channelId}.

To keep full points on the real-time social and chat module in ft_transcendence, your /friends-dms page must survive a zero-refresh, two-browser side-by-side evaluation (User A in Window 1, User B in Window 2) where every state transition—friend requests, acceptance, cancellation, unfriending, presence, typing, and first-message delivery—updates instantaneously on both screens.

1. Audit of the 6 Real-Time Gaps on /friends-dms
Real-Time Scenario,Why It Currently Desyncs Without F5,Senior Engineering Fix
1. Friend Request Sent / Cancelled,"Receiver gets a bell notification, but if /friends-dms is already open on Pending, the list doesn't update; cancelling only removes the bell item if friendship.removed isn't also emitted.","Emit friendship.updated / friendship.removed to user_${targetId} on send, accept, reject, cancel, and unfriend, wired to a single defendsoc:friends-updated event on the frontend."
2. First DM After Accepting a Request,"Both users were already connected before the DIRECT channel existed, so neither socket is inside channel_${channelId} yet (or room prefixes mismatch between handleConnection and join_dm).",Standardize on channel_${channelId} everywhere and call this.server.in('user_' + id).socketsJoin('channel_' + channelId) server-side inside the acceptance event handler.
3. Unfriending Mid-Conversation,User A removes User B from the roster; User B still sees User A in their sidebar and can keep typing into an open DirectChatPane.,"Emit friendship.removed to user_${otherUserId}, call socketsLeave('channel_' + channelId), and clear selectedFriend on User B's screen if that chat is open."
4. Multi-Tab Presence & Reconnects,"Closing 1 of 2 tabs marks a user OFFLINE, or a brief socket reconnect leaves onlineUsers and pendingRequests stale.","Reference-count sockets per user (Map<userId, Set<socketId>>) on the gateway and re-run loadRosterData(true) + checkOnlineUsers() on every socket connect event."
5. Incoming DM While Viewing Another Chat,User B messages User A while User A is chatting with User C—User A sees no unread indicator on User B's row in FriendsSidebar.,Emit a lightweight dm.incoming event to user_${recipientId} when a DIRECT message is saved so FriendsSidebar increments an unread badge on the sender's row.
6. Bell ↔ Sidebar State Drift,"Accepting/declining in /friends-dms leaves the unread badge on the top-right bell, and vice versa.","Mark the FRIEND_REQUEST notification isRead: true inside the same Prisma $transaction as respondToFriendRequest, and sync SocketContext state immediately."


```
const FRIENDS_API = '/api/v1/friends';
const CHAT_API = '/api/v1/chat';
const USERS_API = '/api/v1/users';
```
`${USERS_API}/search?search=${encodeURIComponent(trimmed)}`
`${FRIENDS_API}/friend-request-send`
+ AddFriendModal.tsx
`${FRIENDS_API}/requests`



1. Flow 1: Send / Add Friend Request (User A to User B)
![alt text](RequestFriends.png)

2. Flow 2: Accept / Reject Request (User B $\rightarrow$ User A)
![alt text](Accept_Reject.png)

3. Flow 3: Cancel Outbound Pending Request (User A cancels before User B responds)
![alt text](Cancel.png)

4. Flow 4: Remove Existing Friend (User A removes User B from friends )
![alt text](RemoveFriend.png)



#### informations:

---
URL:
A URL stands for **Uniform Resource Locator**. It is the unique address used to find and access a specific web page, image, file, or resource on the internet. divided into 6 Parts:
A typical URL tell your web browser how and where to fetch content:
  • Protocol (Scheme): Tells the browser how to communicate with the server (such as http:// or https:// for secure web pages, or ftp:// for file transfers).
  • Subdomain: An organizational subdivision of the main domain (such as www).
  • Domain Name: The core name of the website that identifies the server or owner (such as example.com).
  • Top-Level Domain (TLD): The extension at the end of the domain (such as .com, .org, or .net).
  • Path: Points to a specific folder or page within the website (such as /blog or /about).
  • Query Parameters & Anchors: Optional extra instructions or specific jump-links on a page (starting with ? or #).

---

Cross-Site Scripting (XSS) is a web security vulnerability that lets attackers inject malicious scripts (usually JavaScript) into a trusted website so they run inside a victim's browser. Because the browser thinks the script comes from the legitimate site, it can access sensitive data like session cookies or act on the user's behalf.
Main Types of XSS:
  - Stored (Persistent): The attacker saves malicious code on the target server (such as in a comment or profile), and it runs whenever any user views that page.
  - Reflected (Non-persistent): The malicious script sits in a crafted link or URL and runs when a victim clicks it and the server reflects the input back in the response.
  - DOM-based: The vulnerability happens in client-side code when JavaScript processes untrusted input (like a URL fragment) and updates the page's Document Object Model (DOM) unsafely.

---

- The DOM (Document Object Model): Think of the DOM as the live blueprint of a webpage inside your browser. When a page uses JavaScript to change text, show a pop-up, or update a menu without reloading the page, it is editing the DOM.
- Client-side code: This is JavaScript that runs directly on your device (the "client"), rather than on the website's main computer (the "server").

Updating the page itself is normal and safe—the problem is how JavaScript updates it.
Websites update the page constantly (for example, showing a new message or changing a button's color). The danger happens when JavaScript treats untrusted user text as HTML code instead of plain text.

Safe Update vs. Unsafe Update
Imagine a page wants to display a name taken from a link (userInput):
  • Safe Update (Treating it as plain text):
    • Method: element.textContent = userInput
    • What happens: If userInput is <script>stealPassword()</script>, the browser literally prints those symbols onto the screen as harmless words. Nothing runs.
  • Unsafe Update (Treating it as HTML code):
    • Method: element.innerHTML = userInput
    • What happens: Because innerHTML tells the browser to build new HTML elements, the browser sees <script> or <img onerror=...> as instructions to execute, not words to display.

---

JWT (JSON Web Token) — The Cryptographic Passport
A JWT is a self-contained, URL-safe string divided into three Base64URL-encoded segments (header.payload.signature):
  - Header: Declares the token type (JWT) and signing algorithm (e.g., HS256).
  - Payload (Claims): Holds non-secret metadata such as sub (the user's UUID), iat (issued-at timestamp), and exp (expiration timestamp). Anyone can decode this segment, so passwords or secrets never go here.
  - Signature: Created on the backend by hashing header + "." + payload with your private JWT_SECRET. When a request arrives, JwtService recalculates this signature. If an attacker alters even a single character in the payload to spoof another userId, the signature invalidates and the server rejects the request immediately.
How It Works:
  • Login. You log into a website with your username and password.
  • Token Creation. The server verifies your credentials, creates a JWT containing your user details, signs it with a secret key, and sends it back to your browser.
  • Storing the JWT token in localStorage like .
  • Subsequent Requests. Every time you click a link or request data, your browser sends the JWT along with the request.
  • Verification. The server checks the signature. If the signature is valid, the server trusts the data inside the token without needing to look up your session in a database.
> Note: A standard JWT is signed, not encrypted. Anyone who intercepts the token can decode the header and payload to read the information inside (tools jwt.io). Because of this, we never store sensitive data like passwords inside a JWT.
> Note: Because a standard JWT is `stateless`, server trusts whoever holds it without checking a database. To protect the endpoints developers use a specific set of security defenses. like `HttpOnly`

---

Storing a JWT in localStorage is a classic vulnerability: any JavaScript like XSS, can read localStorage.getItem('access_token') and exfiltrate the user's session.

- httpOnly Cookie:
  HTTP
  `Set-Cookie: access_token=eyJhbGciOi...; HttpOnly; Secure; SameSite=Lax; Path=/`
  Invisible to JavaScript: The HttpOnly flag instructs the browser's C++/Rust networking engine to hide this cookie from document.cookie and all client-side JavaScript. Even if an XSS payload executes in React, it cannot read the token.

  Automatic Wire Attachment: Because React cannot read the token to manually attach an Authorization: Bearer <token> header, the browser automatically injects the Cookie header into every same-origin HTTP request and WebSocket handshake when withCredentials: true is enabled.

---

Browser Storage Options:
Built-in client-side storage engines that let web browsers persist data locally on the user's device instead of re-fetching everything from the server on every request. Divided into 5 main mechanisms:
  - **Cookies (~4KB):** Small text key-value pairs that automatically travel back and forth in HTTP headers between the browser and server on every request. Used for session tracking and authentication tokens (locked with the `HttpOnly` flag so JavaScript/XSS cannot read them).
  - **localStorage (~5MB):** Persistent key-value string storage that survives tab closes, browser quits, and system reboots until cleared by user history/cache or app code. Used for non-sensitive preferences like dark/light theme, language, or form drafts.
  - **sessionStorage (~5MB):** Tab-isolated key-value string storage that lives only for a single browser tab and is wiped immediately when that tab closes. Used for temporary, single-session state like multi-step checkout flows.
  - **IndexedDB (Hundreds of MBs–GBs):** Full built-in browser database capable of storing complex structured objects, files, images, and large datasets. Used for offline-first web apps (e.g., docs, media editors, games) that cache heavy data locally and sync later.
  - **Cache Storage (Service Worker Cache):** Storage designed to save complete HTTP network responses (HTML, CSS, JS, images). Used for Progressive Web Apps (PWAs) and offline-first sites to serve instant repeat visits without network access.

Storage Selection Rule (Security vs. State)
  - **Sensitive Auth Tokens (JWT / Session IDs):** Use **`HttpOnly` Cookies** — automatically sent on requests while remaining inaccessible to client-side JavaScript (`document.cookie`), preventing XSS token theft.
  - **Non-Sensitive UI & App State:** Use **`localStorage` / `sessionStorage` / `IndexedDB`** — directly readable by JavaScript, fast for client state, never safe for secrets.

---

if (!isOpen) return null; serves two purposes:
  - Hides the Modal from the DOM: When isOpen is false, returning null tells React to render nothing so the modal overlay is completely removed from the page.
  - Respects React's Rules of Hooks (Why it is placed after useEffect): React requires all hooks (useState, useEffect, etc.) to execute unconditionally in the exact same order on every render. If you put if (!isOpen) return null; above useEffect, opening the modal would change the number of hooks executed between renders and crash the component with a "Rendered more hooks than during the previous render" error.

---

is the official, standardized module system built into JavaScript (introduced in ES6/ES2015). It uses import and export statements to organize and share code across modern browsers, Node.js, Deno, and Bun.

---
