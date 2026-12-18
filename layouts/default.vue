<template>
  <v-app>
    <v-navigation-drawer
      v-model="drawer"
      app
      permanent
      class="admin-drawer"
    >
      <div class="drawer-brand d-flex align-center justify-center px-4 py-4">
        <v-img
          src="/logo/quizlanka-logo1.png"
          max-width="220"
          height="65"
          contain
          alt="QuizLanka AI Logo"
        />
      </div>

      <v-divider class="drawer-divider" />

      <v-list dense nav class="pt-2">
        <template v-for="section in navSections">
          <v-subheader
            :key="section.title + '-header'"
            class="section-heading"
          >
            {{ section.title }}
          </v-subheader>

          <v-list-item
            v-for="item in section.items"
            :key="item.to"
            :to="item.to"
            exact
            class="nav-item"
            active-class="nav-item--active"
          >
            <v-list-item-icon class="mr-3">
              <v-icon size="20">
                {{ item.icon }}
              </v-icon>
            </v-list-item-icon>

            <v-list-item-title>
              {{ item.title }}
            </v-list-item-title>
          </v-list-item>

          <v-divider
            :key="section.title + '-div'"
            class="drawer-divider my-2"
          />
        </template>
      </v-list>
    </v-navigation-drawer>

    <v-app-bar app flat class="admin-appbar" height="64">
      <v-toolbar-title class="appbar-title">
        QuizLanka AI
      </v-toolbar-title>

      <v-spacer />

      <v-btn
        icon
        class="theme-btn mr-2"
        :title="isDark ? 'Switch to light mode' : 'Switch to night mode'"
        :aria-label="isDark ? 'Switch to light mode' : 'Switch to night mode'"
        @click="toggleTheme"
      >
        <v-icon size="20">
          {{ isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}
        </v-icon>
      </v-btn>

      <v-btn
        text
        small
        class="admin-name-btn mr-4 d-none d-sm-flex"
        to="/profile"
      >
        <v-icon size="18" class="mr-2">
          mdi-account-circle-outline
        </v-icon>

        {{ adminName }}
      </v-btn>

      <v-btn
        text
        small
        class="logout-btn"
        @click="logout"
      >
        <v-icon size="16" class="mr-1">
          mdi-logout
        </v-icon>
        Logout
      </v-btn>
    </v-app-bar>

    <v-main class="admin-main">
      <v-container fluid class="pa-6">
        <nuxt />
      </v-container>
    </v-main>
  </v-app>
</template>

<script>
export default {

  data () {
    return {
      drawer: true,
      navSections: [
        {
          title: 'MAIN',
          items: [
            { title: 'Dashboard', to: '/dashboard', icon: 'mdi-view-dashboard-outline' }
          ]
        },
        {
          title: 'EDUCATION',
          items: [
            { title: 'Grades', to: '/grades', icon: 'mdi-school-outline' },
            { title: 'Subjects', to: '/subjects', icon: 'mdi-book-open-page-variant-outline' },
            { title: 'Lessons', to: '/lessons', icon: 'mdi-book-education-outline' },
            { title: 'Lessons bulk upload', to: '/admin/lessons/import', icon: 'mdi-file-excel-outline' }
          ]
        },
        {
          title: 'Government Exams',
          items: [
            { title: 'Exam Categories', to: '/Government Exams/government-exam-categories', icon: 'mdi-school-outline' },
            { title: 'Manage Exams', to: '/Government Exams/government-exams', icon: 'mdi-book-open-page-variant-outline' },
            { title: 'Exam Subjects', to: '/Government Exams/government-exam-subjects', icon: 'mdi-book-open-page-variant-outline' },
            { title: 'Upcoming Exams', to: '/Government Exams/upcoming-exams', icon: 'mdi-calendar-clock' },
            { title: 'Gazette & Latest News', to: '/Government Exams/gazette-news', icon: 'mdi-newspaper-variant-outline' }
          ]
        },
        {
          title: 'CONTENT',
          items: [
            {
              title: 'Materials',
              to: '/materials',
              icon: 'mdi-file-pdf-box'
            },
            {
              title: 'Questions',
              to: '/questions',
              icon: 'mdi-help-circle-outline'
            },
            {
              title: 'Past Paper Entry',
              to: '/questions/past-paper-entry',
              icon: 'mdi-file-document-edit-outline'
            },
            {
              title: 'Manual quiz Entry',
              to: '/questions/manual-quiz-entry',
              icon: 'mdi-file-document-edit-outline'
            }
          ]
        },
        {
          title: 'QUIZZES',
          items: [
            { title: 'Quiz History', to: '/quiz-history', icon: 'mdi-history' },
            { title: 'Teacher Management', to: '/teacher', icon: 'mdi-account-school' }
          ]
        }
      ]
    }
  },

  computed: {
    isDark () {
      return this.$vuetify.theme.dark
    },

    adminName () {
      return (
        (this.$store.state.auth.user &&
          this.$store.state.auth.user.name) ||
        'Admin'
      )
    }
  },

  mounted () {
    let saved = null
    try {
      saved = localStorage.getItem('ql-theme')
    } catch (e) {
      // storage can be blocked; fall back to night mode
    }
    this.$vuetify.theme.dark = saved ? saved === 'dark' : true
  },

  methods: {
    toggleTheme () {
      const dark = !this.$vuetify.theme.dark
      this.$vuetify.theme.dark = dark
      try {
        localStorage.setItem('ql-theme', dark ? 'dark' : 'light')
      } catch (e) {
        // ignore: the choice just won't be remembered
      }
    },

    logout () {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      sessionStorage.removeItem('token')
      sessionStorage.removeItem('user')

      this.$store.commit('auth/LOGOUT')

      this.$router.push('/login')
    }
  }

}
</script>

<style scoped>
.admin-name-btn {
  color: var(--ql-text-2) !important;
  text-transform: none;
  letter-spacing: 0;
  font-size: 13px;
  font-weight: 600;
  min-width: auto !important;
  padding: 0 8px !important;
  border-radius: 8px;
  transition: all .2s ease;
}

.admin-name-btn:hover {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
}

.admin-name-btn .v-icon {
  color: inherit !important;
}

.admin-drawer {
  background: var(--ql-drawer) !important;
  border-right: 1px solid var(--ql-border) !important;
}

.drawer-brand {
  background: var(--ql-appbar);
  min-height: 100px;
  width: 100%;
}
.brand-mark-sm {
  width: 32px;
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: linear-gradient(135deg, rgba(34, 211, 238, 0.18), rgba(139, 92, 246, 0.18));
  border: 1px solid rgba(34, 211, 238, 0.35);
}
.brand-text {
  font-weight: 700;
  font-size: 15px;
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
}
.brand-text .accent {
  background: linear-gradient(90deg, #22D3EE, #8B5CF6);
  -webkit-background-clip: text;
  background-clip: text;
  color: transparent;
}

.drawer-divider {
  border-color: var(--ql-border) !important;
}

.section-heading {
  font-size: 11px !important;
  letter-spacing: 0.6px;
  color: var(--ql-faint) !important;
  height: 28px;
}

.nav-item {
  border-radius: 8px;
  margin: 2px 8px;
  color: var(--ql-text-2) !important;
}
.nav-item ::v-deep .v-list-item__title {
  font-size: 13.5px;
  font-weight: 500;
}
.nav-item ::v-deep .v-icon {
  color: var(--ql-muted);
}
.nav-item:hover {
  background: var(--ql-hover);
}
.nav-item--active {
  background: var(--ql-accent-soft) !important;
  border-left: 2px solid var(--ql-accent);
}
.nav-item--active ::v-deep .v-list-item__title {
  color: var(--ql-text);
  font-weight: 700;
}
.nav-item--active ::v-deep .v-icon {
  color: var(--ql-accent) !important;
}

.admin-appbar {
  background: var(--ql-appbar) !important;
  border-bottom: 1px solid var(--ql-border) !important;
}
.appbar-title {
  color: var(--ql-text);
  font-weight: 600;
  font-size: 16px;
  font-family: 'Sora', 'Poppins', sans-serif;
}
.admin-name {
  color: var(--ql-muted);
  font-size: 13px;
}
.logout-btn {
  color: var(--ql-text) !important;
  letter-spacing: 0.3px;
  text-transform: none;
}
.logout-btn:hover {
  color: var(--ql-accent) !important;
}

.admin-main {
  background: var(--ql-main-bg);
  min-height: 100vh;
}

.theme-btn {
  color: var(--ql-text-2) !important;
}
.theme-btn:hover {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
}
</style>

<!--
  Theme variables. Every page can use them: var(--ql-text), var(--ql-surface), var(--ql-border) ...
  The Vuetify root element switches between .theme--dark and .theme--light.
-->
<style>
.v-application.theme--dark {
  --ql-main-bg: radial-gradient(circle at 15% 0%, #14213D 0%, #0B1120 60%, #060912 100%);
  --ql-drawer: #0F1729;
  --ql-appbar: #0B1120;
  --ql-surface: rgba(17, 25, 45, 0.72);
  --ql-surface-solid: #0F1729;
  --ql-border: rgba(148, 163, 184, 0.14);
  --ql-row-line: rgba(148, 163, 184, 0.08);
  --ql-track: rgba(148, 163, 184, 0.12);
  --ql-hover: rgba(148, 163, 184, 0.08);
  --ql-text: #F1F5F9;
  --ql-text-2: #CBD5E1;
  --ql-muted: #94A3B8;
  --ql-faint: #64748B;
  --ql-accent: #22D3EE;
  --ql-accent-soft: rgba(34, 211, 238, 0.1);
  --ql-cyan: #22D3EE;
  --ql-green: #34D399;
  --ql-amber: #F59E0B;
  --ql-red: #F87171;
  --ql-violet: #8B5CF6;
  --ql-pink: #F472B6;
  --ql-slate: #64748B;
}

.v-application.theme--light {
  --ql-main-bg: linear-gradient(180deg, #F5F7FB 0%, #E9EEF6 100%);
  --ql-drawer: #FFFFFF;
  --ql-appbar: #FFFFFF;
  --ql-surface: #FFFFFF;
  --ql-surface-solid: #FFFFFF;
  --ql-border: rgba(15, 23, 42, 0.1);
  --ql-row-line: rgba(15, 23, 42, 0.07);
  --ql-track: rgba(15, 23, 42, 0.08);
  --ql-hover: rgba(15, 23, 42, 0.05);
  --ql-text: #0F172A;
  --ql-text-2: #334155;
  --ql-muted: #475569;
  --ql-faint: #64748B;
  --ql-accent: #0E7490;
  --ql-accent-soft: rgba(14, 116, 144, 0.1);
  --ql-cyan: #0891B2;
  --ql-green: #059669;
  --ql-amber: #D97706;
  --ql-red: #DC2626;
  --ql-violet: #7C3AED;
  --ql-pink: #DB2777;
  --ql-slate: #94A3B8;
}
</style>
