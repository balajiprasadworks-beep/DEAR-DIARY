import "@fontsource-variable/nunito-sans"
import "@fontsource/cormorant-garamond/600.css"
import "@fontsource/cormorant-garamond/700.css"
import { createRoot } from "react-dom/client"
import { App } from "./App"
import { ProfileGate } from "./ProfileGate"
import { lazy, Suspense } from "react"
import "./style.css"

const SendPage = lazy(() => import("./SendPage").then((m) => ({ default: m.SendPage })))

createRoot(document.getElementById("root")!).render(location.pathname === "/send" ? <Suspense><SendPage /></Suspense> : <ProfileGate><App /></ProfileGate>)
