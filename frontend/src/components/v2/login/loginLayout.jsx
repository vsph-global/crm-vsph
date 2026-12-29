import { publicAsset } from "../../../utils/deployment.js";
import { Outlet } from 'react-router-dom'
import LoginBrandPanel from './loginLeftSection'
import './login.css'

const LoginLayout = () => (
    <div className="crm-login">
        <LoginBrandPanel />
        <main className="crm-login-main">
            <div className="crm-login-content">
                <div className="crm-login-panel">
                    <header className="crm-login-header">
                        <img src={publicAsset("vsph-logo-dark.png")} alt="VSPH" className="crm-login-logo" />
                    </header>
                    <Outlet />
                </div>
            </div>
            <footer className="crm-login-footer">
                © {new Date().getFullYear()} VSPH
            </footer>
        </main>
    </div>
)

export default LoginLayout
