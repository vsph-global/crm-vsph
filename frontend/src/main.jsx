import { createRoot } from 'react-dom/client'
import './index.css'
import App from './App.jsx'
import { isContactPreview, isContactsListPreview, isAccountsListPreview, isOpportunitiesListPreview, isProjectsListPreview, isCampaignsListPreview, isTasksPreview, isEmailTemplatesPreview, isTeamPreview } from './utils/session.js'
import { createBrowserRouter, RouterProvider } from 'react-router-dom'
import { Toaster } from 'react-hot-toast'

const root = createRoot(document.getElementById('root'))

if (import.meta.env.DEV && /^\/dev\/dashboard-preview\/?$/.test(window.location.pathname)) {
  import('./dev/DashboardPreview.jsx').then(({ default: DashboardPreview }) => {
    root.render(<DashboardPreview />)
  }).catch(error => {
    console.error('Unable to start dashboard preview', error)
    root.render(<p role="alert">Unable to load the local dashboard preview. Check the development console.</p>)
  })
} else if (import.meta.env.DEV && isTeamPreview()) {
  import('./dev/TeamWorkspacePreview.jsx').then(({ default: TeamWorkspacePreview }) => {
    root.render(<TeamWorkspacePreview />)
  }).catch(error => {
    console.error('Unable to start team preview', error)
    root.render(<p role="alert">Unable to load the local team preview.</p>)
  })
} else if (import.meta.env.DEV && isEmailTemplatesPreview()) {
  import('./dev/EmailTemplatesPreview.jsx').then(({ default: EmailTemplatesPreview }) => {
    root.render(<EmailTemplatesPreview />)
  }).catch(error => {
    console.error('Unable to start email templates preview', error)
    root.render(<p role="alert">Unable to load the local email templates preview.</p>)
  })
} else if (import.meta.env.DEV && isTasksPreview()) {
  import('./dev/TasksPreview.jsx').then(({ default: TasksPreview }) => {
    root.render(<TasksPreview />)
  }).catch(error => {
    console.error('Unable to start tasks preview', error)
    root.render(<p role="alert">Unable to load the local tasks preview.</p>)
  })
} else if (import.meta.env.DEV && isOpportunitiesListPreview()) {
  import('./dev/OpportunitiesPreview.jsx').then(({ default: OpportunitiesPreview }) => {
    root.render(<OpportunitiesPreview />)
  }).catch(error => {
    console.error('Unable to start opportunities preview', error)
    root.render(<p role="alert">Unable to load the local opportunities preview.</p>)
  })
} else if (import.meta.env.DEV && isCampaignsListPreview()) {
  import('./dev/CampaignsPreview.jsx').then(({ default: CampaignsPreview }) => {
    root.render(<CampaignsPreview />)
  }).catch(error => {
    console.error('Unable to start campaigns preview', error)
    root.render(<p role="alert">Unable to load the local campaigns preview.</p>)
  })
} else if (import.meta.env.DEV && isProjectsListPreview()) {
  import('./dev/ProjectsPreview.jsx').then(({ default: ProjectsPreview }) => {
    root.render(<ProjectsPreview />)
  }).catch(error => {
    console.error('Unable to start projects preview', error)
    root.render(<p role="alert">Unable to load the local projects preview. Check the development console.</p>)
  })
} else if (import.meta.env.DEV && isAccountsListPreview()) {
  import('./dev/AccountsPreview.jsx').then(({ default: AccountsPreview }) => {
    root.render(<AccountsPreview />)
  }).catch(error => {
    console.error('Unable to start accounts preview', error)
    root.render(<p role="alert">Unable to load the local accounts preview. Check the development console.</p>)
  })
} else if (import.meta.env.DEV && (isContactPreview() || isContactsListPreview())) {
  import('./dev/ContactPreview.jsx').then(({ default: ContactPreview }) => {
    root.render(<ContactPreview />)
  }).catch(error => {
    console.error('Unable to start contact preview', error)
    root.render(<p role="alert">Unable to load the local contact preview. Check the development console.</p>)
  })
} else root.render(
    <RouterProvider router={createBrowserRouter([{path:"*",element:<><App/><Toaster position="top-right"/></>}], { basename: import.meta.env.BASE_URL })}/>
)
