
export default function ({ store, redirect }) {
  const token = store.state.auth.token ||
    (process.client &&
      (localStorage.getItem('token') ||
       sessionStorage.getItem('token')))

  if (token) {
    let roles = []

    if (process.client) {
      try {
        const raw = localStorage.getItem('roles') ||
          sessionStorage.getItem('roles')

        roles = raw ? JSON.parse(raw) : []
      } catch (error) {
        roles = []
      }
    }

    if (roles.includes('admin')) {
      return redirect('/dashboard')
    }

    if (roles.includes('teacher')) {
      return redirect('/teacher/dashboard')
    }

    return redirect('/login')
  }
}
