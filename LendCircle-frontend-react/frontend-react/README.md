# LendCircle frontend (React)

The React version of the LendCircle frontend. It talks to the same Node.js backend
(port 4001) and MySQL database as before; nothing on the server side changed.

## Run it

You need two Command Prompt windows.

**Window 1: the backend** (same as before)
```
cd Desktop\LendCircle\backend
npm start
```

**Window 2: the React frontend**
```
cd Desktop\LendCircle\frontend-react
npm install        (first time only)
npm run dev
```
Then open **http://localhost:5173** in your browser.

You no longer double-click `index.html`: a React app runs through the Vite dev server.

## Folder structure

```
index.html                 the one HTML page; React draws everything inside <div id="root">
src/
  main.jsx                 entry point: wraps the app in Router, Auth and Toast providers
  App.jsx                  routes: which page shows for which URL, plus the login guard
  api.js                   every fetch call to the backend, in one place
  format.js                helpers: ₹ format, dates, labels
  index.css                all styles
  context/
    AuthContext.jsx        who is logged in (saved in localStorage)
    ToastContext.jsx       the pop-up notifications
  components/
    Sidebar.jsx            left navigation (NavLink)
    Icon.jsx               all line icons
    ui.jsx                 small reusable pieces: PageHeader, StatCard, StatusBadge, CardTitle, EmptyState
  pages/
    LoginPage.jsx          log in / sign up
    DashboardPage.jsx      balance, loan counts, loan history, warning banner
    NewLoanPage.jsx        the loan form
    RiskScorePage.jsx      risk score and its four factors
    AdminPage.jsx          fraud scan, alerts, freeze / dismiss, audit log
```

## Where each React concept is used

| Concept | Where |
|---|---|
| Components and props | `ui.jsx` (`StatCard`, `StatusBadge`), `FactorBar` in `RiskScorePage.jsx`, `AlertActions` in `AdminPage.jsx` |
| `useState` | Every page: form values, lists from the API, loading flags |
| `useEffect` | Loading data when a page opens (Dashboard, New Loan, Risk Score, Admin) |
| Controlled inputs | Login form and loan form: `value={form.amount}` + `onChange` |
| Conditional rendering | Warning banner, Name field on Sign up, loading / empty / table states |
| Lists and `key` | Loan table, borrower dropdown, alerts, audit log, sidebar menu |
| Context + custom hooks | `AuthContext` (`useAuth`), `ToastContext` (`useToast`) |
| React Router | `App.jsx` (`Routes`, `Route`, `Navigate`, `Outlet`), `Sidebar.jsx` (`NavLink`) |
| Protected route | `ProtectedLayout` in `App.jsx` sends logged-out users to `/login` |
| Lifting state / callbacks | `AlertActions` calls `onFreeze` / `onDismiss` from its parent page |
