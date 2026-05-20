import { BrowserRouter, Routes, Route } from 'react-router-dom'
import { AuthProvider } from './context/AuthContext'
import ProtectedRoute from './components/ProtectedRoute'
import Login from './pages/Login'
import Dashboard from './pages/Dashboard'
import Donors from './pages/Donors'
import Sponsors from './pages/Sponsors'
import Children from './pages/Children'
import Programs from './pages/Programs'
import Campaigns from './pages/Campaigns'
import Donations from './pages/Donations'
import Volunteers from './pages/Volunteers'
import MediaInquiries from "./pages/MediaInquiries"
import Gallery from './pages/Gallery'
import Events from './pages/Events' 
import Registrations from "./pages/registration";import './App.css'

function App() {
  return (
    <AuthProvider>
      <BrowserRouter>
        <Routes>
          <Route path="/login" element={<Login />} />
          <Route path="/" element={<ProtectedRoute><Dashboard /></ProtectedRoute>} />
          <Route path="/donors" element={<ProtectedRoute><Donors /></ProtectedRoute>} />
          <Route path="/sponsors" element={<ProtectedRoute><Sponsors /></ProtectedRoute>} />
          <Route path="/children" element={<ProtectedRoute><Children /></ProtectedRoute>} />
          <Route path="/programs" element={<ProtectedRoute><Programs /></ProtectedRoute>} />
          <Route path="/campaigns" element={<ProtectedRoute><Campaigns /></ProtectedRoute>} />
          <Route path="/donations" element={<ProtectedRoute><Donations /></ProtectedRoute>} />
          <Route path="/volunteers" element={<ProtectedRoute><Volunteers /></ProtectedRoute>} />
          <Route path="/media-inquiries" element={<ProtectedRoute><MediaInquiries /></ProtectedRoute>} />
          <Route path="/gallery" element={<ProtectedRoute><Gallery /></ProtectedRoute>} />
          <Route path="/events" element={<ProtectedRoute><Events /></ProtectedRoute>} />  
          <Route path="/registrations" element={<Registrations />} />
          {/* ← ADD THIS */}
        </Routes>
      </BrowserRouter>
    </AuthProvider>
  )
}

export default App