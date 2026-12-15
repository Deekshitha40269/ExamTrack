
import { useState } from 'react'
import {
  Menu,
  X,
  LayoutDashboard,
  Users,
  BookOpen,
  ClipboardList,
  Award,
  BarChart3,
  LogOut,
  GraduationCap,
  CalendarCheck,
  CalendarDays,
  FileBarChart
} from 'lucide-react'

import './NavigationMenu.css'

function NavigationMenu({ currentPage, onNavigate, onLogout }) {
  const [menuOpen, setMenuOpen] = useState(false)

  const menuItems = [
    { name: 'Dashboard', icon: LayoutDashboard, page: 'dashboard' },
    { name: 'Students', icon: Users, page: 'students' },
    { name: 'Subjects', icon: BookOpen, page: 'subjects' },
    { name: 'Examinations', icon: ClipboardList, page: 'examinations' },
    { name: 'Marks Management', icon: Award, page: 'marks' },
    { name: 'Results', icon: BarChart3, page: 'results' },
    { name: 'Attendance', icon: CalendarCheck, page: 'attendance' },
    { name: 'Timetable', icon: CalendarDays, page: 'timetable' },
    { name: 'Reports', icon: FileBarChart, page: 'reports' }
  ]

  const navigateTo = (page) => {
    onNavigate(page)
    setMenuOpen(false)
  }

  return (
    <>
      <button
        type="button"
        className="examtrack-menu-button"
        onClick={() => setMenuOpen(true)}
        aria-label="Open navigation menu"
      >
        <Menu size={25} />
      </button>

      {menuOpen && (
        <>
          <div
            className="examtrack-menu-backdrop"
            onClick={() => setMenuOpen(false)}
          />

          <aside className="examtrack-navigation-menu">

            <div className="examtrack-menu-header">
              <div className="examtrack-menu-brand">
                <GraduationCap size={25} />
                <span>ExamTrack</span>
              </div>

              <button
                type="button"
                onClick={() => setMenuOpen(false)}
                aria-label="Close navigation menu"
              >
                <X size={23} />
              </button>
            </div>

            <p className="examtrack-menu-label">MAIN MENU</p>

            <nav className="examtrack-menu-links">
              {menuItems.map((item) => {
                const Icon = item.icon

                return (
                  <button
                    type="button"
                    key={item.page}
                    className={
                      currentPage === item.page
                        ? 'examtrack-menu-link active'
                        : 'examtrack-menu-link'
                    }
                    onClick={() => navigateTo(item.page)}
                  >
                    <Icon size={19} />
                    <span>{item.name}</span>
                  </button>
                )
              })}
            </nav>

            <div className="examtrack-menu-bottom">
              <button
                type="button"
                className="examtrack-menu-logout"
                onClick={() => {
                  setMenuOpen(false)
                  onLogout()
                }}
              >
                <LogOut size={19} />
                <span>Logout</span>
              </button>
            </div>

          </aside>
        </>
      )}
    </>
  )
}

export default NavigationMenu
