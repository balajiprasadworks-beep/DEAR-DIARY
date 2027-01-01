import "@fontsource-variable/nunito-sans"
import "@fontsource/young-serif"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { lazy, Suspense } from "react"
import "./style.css"

const SendPage = lazy(() => import("./SendPage").then((m) => ({ default: m.SendPage })))

createRoot(document.getElementById("root")!).render(location.pathname === "/send" ? <Suspense><SendPage /></Suspense> : <App />)
