<template>
  <v-app class="ql-app">
    <a href="#main-content" class="skip-link">Skip to main content</a>

    <!-- ============ SIDE NAVIGATION ============ -->
    <v-navigation-drawer
      v-model="drawer"
      app
      width="268"
      class="ql-drawer"
    >
      <!-- Brand -->
      <div class="brand">
        <span class="brand-mark">
          <v-icon color="#0B1120" size="22">
            mdi-school
          </v-icon>
        </span>
        <div>
          <div class="brand-name">
            QuizLanka AI
          </div>
          <div class="brand-sub">
            Teacher portal
          </div>
        </div>
      </div>

      <nav aria-label="Teacher navigation" class="nav-scroll">
        <v-list nav dense class="nav-list">
          <v-list-item to="/teacher/dashboard" exact class="nav-item">
            <v-list-item-icon>
              <v-icon>mdi-view-dashboard-outline</v-icon>
            </v-list-item-icon>
            <v-list-item-content>
              <v-list-item-title>Dashboard</v-list-item-title>
            </v-list-item-content>
          </v-list-item>

          <div class="nav-group">
            Teacher tools
          </div>

          <v-list-item
            v-for="item in filteredMenuItems"
            :key="item.permission"
            :to="item.route"
            class="nav-item"
          >
            <v-list-item-icon>
              <v-icon>{{ item.icon }}</v-icon>
            </v-list-item-icon>
            <v-list-item-content>
              <v-list-item-title>{{ item.title }}</v-list-item-title>
            </v-list-item-content>
          </v-list-item>

          <div v-if="!filteredMenuItems.length" class="nav-empty">
            No tools have been enabled for you yet. Ask your administrator for access.
          </div>
        </v-list>
      </nav>

      <template #append>
        <div class="drawer-foot">
          <div class="user-card">
            <span class="avatar">{{ initials }}</span>
            <div class="user-text">
              <div class="user-name">
                {{ user.name || 'Teacher' }}
              </div>
              <div v-if="user.email" class="user-email">
                {{ user.email }}
              </div>
            </div>
          </div>

          <v-btn block text class="logout-btn" @click="logout">
            <v-icon left size="18">
              mdi-logout
            </v-icon>
            Log out
          </v-btn>
        </div>
      </template>
    </v-navigation-drawer>

    <!-- ============ TOP BAR ============ -->
    <v-app-bar app flat class="ql-bar">
      <v-app-bar-nav-icon aria-label="Toggle menu" @click="drawer = !drawer" />

      <v-toolbar-title class="bar-title">
        {{ pageTitle }}
      </v-toolbar-title>

      <v-spacer />

      <v-tooltip bottom>
        <template #activator="{ on, attrs }">
          <v-btn
            icon
            :aria-label="$vuetify.theme.dark ? 'Switch to light mode' : 'Switch to dark mode'"
            v-bind="attrs"
            v-on="on"
            @click="toggleTheme"
          >
            <v-icon>
              {{ $vuetify.theme.dark ? 'mdi-white-balance-sunny' : 'mdi-moon-waning-crescent' }}
            </v-icon>
          </v-btn>
        </template>
        <span>{{ $vuetify.theme.dark ? 'Light mode' : 'Dark mode' }}</span>
      </v-tooltip>

      <v-menu offset-y left>
        <template #activator="{ on, attrs }">
          <v-btn text class="user-btn" v-bind="attrs" v-on="on">
            <span class="avatar avatar--sm">{{ initials }}</span>
            <span class="user-btn-name d-none d-sm-inline">
              {{ user.name || 'Teacher' }}
            </span>
            <v-icon right small>
              mdi-chevron-down
            </v-icon>
          </v-btn>
        </template>

        <v-list dense class="user-menu">
          <v-list-item>
            <v-list-item-content>
              <v-list-item-title class="font-weight-medium">
                {{ user.name || 'Teacher' }}
              </v-list-item-title>
              <v-list-item-subtitle>{{ user.email }}</v-list-item-subtitle>
            </v-list-item-content>
          </v-list-item>
          <v-divider />
          <v-list-item @click="logout">
            <v-list-item-icon class="mr-3">
              <v-icon small color="error">
                mdi-logout
              </v-icon>
            </v-list-item-icon>
            <v-list-item-title class="error--text">
              Log out
            </v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>
    </v-app-bar>

    <!-- ============ CONTENT ============ -->
    <v-main>
      <v-container id="main-content" fluid class="pa-4 pa-md-6" tabindex="-1">
        <Nuxt />
      </v-container>
    </v-main>
  </v-app>
</template>

<script>
export default {
  data () {
    return {
      // null lets Vuetify open it on desktop and keep it closed on mobile.
      drawer: null,
      user: {},
      permissions: [],

      menuItems: [
        {
          title: 'Manual Quiz Entry',
          icon: 'mdi-pencil-plus',
          permission: 'manual_quiz_entry',
          route: '/teacher/manual-quiz-entry'
        },
        {
          title: 'Approved Quizzes',
          icon: 'mdi-check-decagram-outline',
          permission: 'approved_quizzes',
          route: '/teacher/approved-quizzes'
        },
        {
          title: 'AI Chatbot',
          icon: 'mdi-robot-outline',
          permission: 'ai_chatbot',
          route: '/teacher/ai-chatbot'
        },
        {
          title: 'AI Question Generation',
          icon: 'mdi-auto-fix',
          permission: 'ai_question_generation',
          route: '/teacher/ai-question-generation'
        },
        {
          title: 'Final Paper Generation',
          icon: 'mdi-file-document-edit-outline',
          permission: 'final_paper_generation',
          route: '/teacher/final-paper-generation'
        },
        {
          title: 'Paper Download',
          icon: 'mdi-download',
          permission: 'paper_download',
          route: '/teacher/paper-download'
        },
        {
          title: 'Quiz PDF Download',
          icon: 'mdi-file-pdf-box',
          permission: 'quiz_pdf_download',
          route: '/teacher/quiz-pdf-download'
        },
        {
          title: 'Answer Sheet Download',
          icon: 'mdi-clipboard-list-outline',
          permission: 'answer_sheet_download',
          route: '/teacher/answer-sheet-download'
        }
      ]
    }
  },

  computed: {
    filteredMenuItems () {
      return this.menuItems.filter(item =>
        this.permissions.includes(item.permission)
      )
    },

    // Shown in the top bar so people always know where they are.
    pageTitle () {
      const path = this.$route.path

      if (path === '/teacher/dashboard') {
        return 'Dashboard'
      }

      const item = this.menuItems.find(menu => path.startsWith(menu.route))

      return item ? item.title : 'Teacher portal'
    },

    initials () {
      const name = (this.user && this.user.name) || 'Teacher'

      return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('')
    }
  },

  mounted () {
    this.loadTeacherData()
    this.restoreTheme()
  },

  methods: {
    loadTeacherData () {
      try {
        const rawUser = localStorage.getItem('user') ||
          sessionStorage.getItem('user')

        const rawPermissions = localStorage.getItem('permissions') ||
          sessionStorage.getItem('permissions')

        this.user = rawUser ? JSON.parse(rawUser) : {}
        this.permissions = rawPermissions
          ? JSON.parse(rawPermissions)
          : []
      } catch (error) {
        this.user = {}
        this.permissions = []
      }
    },

    // Re-applies the theme the teacher picked last time.
    restoreTheme () {
      try {
        const saved = localStorage.getItem('ql-theme')

        if (saved === 'dark' || saved === 'light') {
          this.$vuetify.theme.dark = saved === 'dark'
        }
      } catch (error) {
        // Storage is unavailable; keep the default theme.
      }
    },

    toggleTheme () {
      this.$vuetify.theme.dark = !this.$vuetify.theme.dark

      if (process.client) {
        localStorage.setItem(
          'ql-theme',
          this.$vuetify.theme.dark ? 'dark' : 'light'
        )
      }
    },

    logout () {
      ;['token', 'user', 'roles', 'permissions'].forEach((key) => {
        localStorage.removeItem(key)
        sessionStorage.removeItem(key)
      })

      this.$store.commit('auth/LOGOUT')
      this.$router.push('/login')
    }
  }
}
</script>

<!-- Theme tokens. Not scoped so the teacher pages inside <Nuxt /> can use them too. -->
<style>
.v-application.theme--dark {
  --ql-canvas: #0B1120;
  --ql-surface: rgba(17, 25, 45, 0.72);
  --ql-surface-solid: #111A2E;
  --ql-border: rgba(148, 163, 184, 0.16);
  --ql-text: #F1F5F9;
  --ql-muted: #94A3B8;
  --ql-faint: #64748B;
  --ql-accent: #22D3EE;
  --ql-accent-soft: rgba(34, 211, 238, 0.12);
  --ql-hover: rgba(255, 255, 255, 0.05);
}
.v-application.theme--light {
  --ql-canvas: #F4F6FA;
  --ql-surface: #FFFFFF;
  --ql-surface-solid: #FFFFFF;
  --ql-border: rgba(15, 23, 42, 0.1);
  --ql-text: #0F172A;
  --ql-muted: #475569;
  --ql-faint: #64748B;
  --ql-accent: #0E7490;
  --ql-accent-soft: rgba(14, 116, 144, 0.1);
  --ql-hover: rgba(15, 23, 42, 0.04);
}
.ql-app.v-application { background: var(--ql-canvas) !important; }
</style>

<style scoped>
.skip-link {
  position: absolute;
  left: 12px;
  top: -48px;
  z-index: 1000;
  padding: 8px 14px;
  border-radius: 8px;
  background: #22D3EE;
  color: #0B1120;
  font-weight: 600;
  transition: top 0.15s ease;
}
.skip-link:focus { top: 12px; }

/* ---------- Drawer ---------- */
.ql-drawer {
  background: var(--ql-surface-solid) !important;
  border-right: 1px solid var(--ql-border) !important;
}
.ql-drawer ::v-deep .v-navigation-drawer__content { display: flex; flex-direction: column; }
.nav-scroll { flex: 1 1 auto; overflow-y: auto; }

.brand { display: flex; align-items: center; gap: 12px; padding: 20px 20px 16px; }
.brand-mark {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 12px;
  background: linear-gradient(135deg, #22D3EE, #6366F1);
}
.brand-name { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; font-size: 17px; line-height: 1.2; }
.brand-sub { color: var(--ql-muted); font-size: 12.5px; }

.nav-list { padding: 4px 12px 12px; background: transparent !important; }
.nav-group {
  padding: 16px 12px 6px;
  color: var(--ql-faint);
  font-size: 11.5px;
  font-weight: 700;
  letter-spacing: 0.6px;
  text-transform: uppercase;
}
.nav-item { margin-bottom: 2px; border-radius: 10px !important; }
.nav-item ::v-deep .v-list-item__title { color: var(--ql-text); font-size: 14px; font-weight: 500; }
.nav-item ::v-deep .v-icon { color: var(--ql-muted); }
.nav-item:hover { background: var(--ql-hover); }
.nav-item.v-list-item--active { background: var(--ql-accent-soft) !important; }
.nav-item.v-list-item--active ::v-deep .v-list-item__title,
.nav-item.v-list-item--active ::v-deep .v-icon { color: var(--ql-accent) !important; font-weight: 600; }
.nav-item.v-list-item--active::before { opacity: 0 !important; }
.nav-item:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 1px; }
.nav-empty { padding: 8px 12px; color: var(--ql-muted); font-size: 13px; line-height: 1.5; }

.drawer-foot { padding: 12px; border-top: 1px solid var(--ql-border); }
.user-card { display: flex; align-items: center; gap: 10px; padding: 8px; margin-bottom: 6px; }
.user-text { min-width: 0; }
.user-name { color: var(--ql-text); font-size: 13.5px; font-weight: 600; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.user-email { color: var(--ql-muted); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.logout-btn { justify-content: flex-start; color: #F87171 !important; text-transform: none; letter-spacing: 0; font-weight: 600; }

.avatar {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  background: linear-gradient(135deg, #22D3EE, #6366F1);
  color: #0B1120;
  font-size: 13px;
  font-weight: 700;
}
.avatar--sm { width: 30px; height: 30px; font-size: 12px; }

/* ---------- App bar ---------- */
.ql-bar {
  background: var(--ql-canvas) !important;
  border-bottom: 1px solid var(--ql-border) !important;
}
.ql-bar ::v-deep .v-icon { color: var(--ql-muted); }
.bar-title { color: var(--ql-text); font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 17px; }
.user-btn { text-transform: none; letter-spacing: 0; color: var(--ql-text) !important; }
.user-btn-name { margin-left: 8px; font-weight: 600; }
.user-menu { min-width: 220px; }
.v-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }
</style>
