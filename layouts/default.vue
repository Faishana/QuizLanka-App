<template>
  <v-app>
    <!-- =====================================
         SIDEBAR
    ====================================== -->
    <v-navigation-drawer
      v-model="drawer"
      app
      :permanent="!$vuetify.breakpoint.mobile"
      :temporary="$vuetify.breakpoint.mobile"
      :width="278"
      class="admin-drawer"
    >
      <!-- BRAND -->
      <div class="drawer-brand">
        <!-- Dark mode uses logo1, light mode uses logo2 -->
        <v-img
          :key="logoSrc"
          :src="logoSrc"
          max-width="205"
          height="58"
          contain
          alt="QuizLanka AI Logo"
        />

        <div class="brand-caption">
          ADMIN CONSOLE
        </div>
      </div>

      <v-divider class="drawer-divider" />

      <!-- NAVIGATION -->
      <v-list dense nav class="sidebar-navigation">
        <div
          v-for="section in navSections"
          :key="section.title"
          class="navigation-section"
        >
          <div class="section-heading">
            {{ section.title }}
          </div>

          <template v-for="item in section.items">
            <!-- COLLAPSIBLE MODULE -->
            <v-list-group
              v-if="item.children"
              :key="item.key"
              :value="Boolean(openGroups[item.key])"
              :class="{
                'nav-group--active': groupIsActive(item)
              }"
              class="nav-group"
              no-action
              @input="setGroupOpen(item.key, $event)"
            >
              <template #activator>
                <v-list-item-icon class="group-icon">
                  <v-icon size="20">
                    {{ item.icon }}
                  </v-icon>
                </v-list-item-icon>

                <v-list-item-content>
                  <v-list-item-title class="group-title">
                    {{ item.title }}
                  </v-list-item-title>
                </v-list-item-content>
              </template>

              <div class="nav-children">
                <v-list-item
                  v-for="child in item.children"
                  :key="child.to"
                  :to="child.to"
                  exact
                  class="nav-child"
                  :class="{
                    'nav-child--active': isRouteActive(child)
                  }"
                  active-class="nav-child--active"
                  @click="closeMobileDrawer"
                >
                  <v-list-item-icon class="child-icon">
                    <v-icon size="16">
                      {{ child.icon }}
                    </v-icon>
                  </v-list-item-icon>

                  <v-list-item-content>
                    <v-list-item-title>
                      {{ child.title }}
                    </v-list-item-title>
                  </v-list-item-content>
                </v-list-item>
              </div>
            </v-list-group>

            <!-- SINGLE NAVIGATION ITEM -->
            <v-list-item
              v-else
              :key="item.to"
              :to="item.to"
              exact
              class="nav-item"
              active-class="nav-item--active"
              @click="closeMobileDrawer"
            >
              <v-list-item-icon class="group-icon">
                <v-icon size="20">
                  {{ item.icon }}
                </v-icon>
              </v-list-item-icon>

              <v-list-item-content>
                <v-list-item-title>
                  {{ item.title }}
                </v-list-item-title>
              </v-list-item-content>
            </v-list-item>
          </template>
        </div>
      </v-list>

      <!-- SIDEBAR FOOTER -->
      <template #append>
        <div class="drawer-footer">
          <v-list-item
            to="/profile"
            class="profile-item"
            @click="closeMobileDrawer"
          >
            <v-avatar size="37" class="profile-avatar">
              <span>{{ adminInitials }}</span>
            </v-avatar>

            <v-list-item-content class="ml-3">
              <v-list-item-title class="profile-name">
                {{ adminName }}
              </v-list-item-title>

              <v-list-item-subtitle class="profile-role">
                Administrator
              </v-list-item-subtitle>
            </v-list-item-content>

            <v-icon size="18" class="profile-arrow">
              mdi-chevron-right
            </v-icon>
          </v-list-item>

          <div class="drawer-footer-caption">
            <span class="workspace-dot" />
            Admin workspace
          </div>
        </div>
      </template>
    </v-navigation-drawer>

    <!-- =====================================
         TOP APP BAR
    ====================================== -->
    <v-app-bar
      app
      flat
      class="admin-appbar"
      height="64"
    >
      <v-app-bar-nav-icon
        v-if="$vuetify.breakpoint.mobile"
        class="theme-btn mr-2"
        aria-label="Open navigation"
        @click="drawer = !drawer"
      />

      <div class="appbar-page">
        <div class="appbar-breadcrumb">
          Admin Console

          <template v-if="currentModule">
            <v-icon size="13">
              mdi-chevron-right
            </v-icon>

            {{ currentModule }}
          </template>
        </div>

        <div class="appbar-title">
          {{ currentPageTitle }}
        </div>
      </div>

      <v-spacer />

      <!-- THEME -->
      <v-btn
        icon
        class="theme-btn mr-2"
        :title="isDark ? 'Switch to light mode' : 'Switch to night mode'"
        :aria-label="isDark ? 'Switch to light mode' : 'Switch to night mode'"
        @click="toggleTheme"
      >
        <v-icon size="21">
          {{ isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}
        </v-icon>
      </v-btn>

      <v-divider
        vertical
        inset
        class="appbar-divider mx-2 d-none d-sm-flex"
      />

      <!-- ADMIN PROFILE -->
      <v-menu
        offset-y
        left
        min-width="220"
      >
        <template #activator="{ on, attrs }">
          <v-btn
            text
            class="account-btn"
            v-bind="attrs"
            v-on="on"
          >
            <v-avatar size="32" class="profile-avatar">
              <span>{{ adminInitials }}</span>
            </v-avatar>

            <span class="account-name ml-2 d-none d-sm-inline">
              {{ adminName }}
            </span>

            <v-icon size="17" class="ml-1">
              mdi-chevron-down
            </v-icon>
          </v-btn>
        </template>

        <v-list dense class="account-menu">
          <div class="account-menu-header">
            <div class="profile-name">
              {{ adminName }}
            </div>

            <div class="profile-role">
              Administrator
            </div>
          </div>

          <v-divider class="drawer-divider" />

          <v-list-item to="/profile">
            <v-list-item-icon>
              <v-icon size="19">
                mdi-account-circle-outline
              </v-icon>
            </v-list-item-icon>

            <v-list-item-title>
              My profile
            </v-list-item-title>
          </v-list-item>

          <v-list-item @click="toggleTheme">
            <v-list-item-icon>
              <v-icon size="19">
                {{ isDark
                  ? 'mdi-weather-sunny'
                  : 'mdi-weather-night' }}
              </v-icon>
            </v-list-item-icon>

            <v-list-item-title>
              {{ isDark ? 'Light mode' : 'Dark mode' }}
            </v-list-item-title>
          </v-list-item>

          <v-divider class="drawer-divider" />

          <v-list-item @click="logout">
            <v-list-item-icon>
              <v-icon size="19" color="error">
                mdi-logout
              </v-icon>
            </v-list-item-icon>

            <v-list-item-title class="logout-text">
              Sign out
            </v-list-item-title>
          </v-list-item>
        </v-list>
      </v-menu>
    </v-app-bar>

    <!-- =====================================
         MAIN CONTENT
    ====================================== -->
    <v-main class="admin-main">
      <v-container
        fluid
        class="pa-3 pa-sm-5 pa-lg-6"
      >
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

      openGroups: {},

      navSections: [
        /* =====================================
           WORKSPACE
        ====================================== */
        {
          title: 'WORKSPACE',

          items: [
            {
              title: 'Dashboard',
              to: '/dashboard',
              icon: 'mdi-view-dashboard-outline'
            }
          ]
        },

        /* =====================================
           EDUCATION & CONTENT
        ====================================== */
        {
          title: 'EDUCATION & CONTENT',

          items: [

            /* CONTENT OVERVIEW */
            {
              title: 'Content Overview',
              to: '/content-overview',
              icon: 'mdi-chart-box-outline'
            },

            /* ACADEMIC MANAGEMENT */
            {
              key: 'academics',
              title: 'Academic Management',
              icon: 'mdi-school-outline',

              children: [
                {
                  title: 'Grades',
                  to: '/grades',
                  icon: 'mdi-layers-triple-outline'
                },
                {
                  title: 'Subjects',
                  to: '/subjects',
                  icon: 'mdi-book-open-page-variant-outline'
                },
                {
                  title: 'Lessons',
                  to: '/lessons',
                  icon: 'mdi-book-education-outline'
                },
                {
                  title: 'Bulk Lesson Import',
                  to: '/lessons-import',
                  icon: 'mdi-file-excel-outline'
                }
              ]
            },

            /* GOVERNMENT EXAMS */
            {
              key: 'government-exams',
              title: 'Government Exams',
              icon: 'mdi-bank-outline',

              children: [
                {
                  title: 'Exam Categories',
                  to: '/Government Exams/government-exam-categories',
                  icon: 'mdi-shape-outline'
                },
                {
                  title: 'Manage Exams',
                  to: '/Government Exams/government-exams',
                  icon: 'mdi-clipboard-text-outline'
                },
                {
                  title: 'Exam Subjects',
                  to: '/Government Exams/government-exam-subjects',
                  icon: 'mdi-book-open-variant'
                },
                {
                  title: 'Upcoming Exams',
                  to: '/Government Exams/upcoming-exams',
                  icon: 'mdi-calendar-clock'
                },
                {
                  title: 'Gazette & Latest News',
                  to: '/Government Exams/gazette-news',
                  icon: 'mdi-newspaper-variant-outline'
                }
              ]
            },

            /* LEARNING MATERIALS */
            {
              key: 'materials',
              title: 'Learning Materials',
              icon: 'mdi-bookshelf',

              children: [
                {
                  title: 'Study Materials',
                  to: '/materials',
                  icon: 'mdi-file-pdf-box'
                }
              ]
            },

            /* QUESTION BANK */
            {
              key: 'question-bank',
              title: 'Question Bank',
              icon: 'mdi-database-outline',

              children: [
                {
                  title: 'All Questions',
                  to: '/questions',
                  icon: 'mdi-help-box-outline'
                },
                {
                  title: 'Manual Entry Questions',
                  to: '/questions/manual-quizzes',
                  icon: 'mdi-help-box-outline'
                },
                {
                  title: 'Manual Quiz Entry',
                  to: '/questions/manual-quiz-entry',
                  icon: 'mdi-pencil-box-outline'
                },
                {
                  title: 'ZIP Bulk Upload',
                  to: '/questions/bulk-zip-upload',
                  icon: 'mdi-file-excel-outline'
                },
                {
                  title: 'Excel Bulk Upload',
                  to: '/questions/Bulk-question-import',
                  icon: 'mdi-file-excel-outline'
                }
              ]
            },

            /* PAST PAPERS */
            {
              key: 'past-papers',
              title: 'Past Papers',
              icon: 'mdi-file-document-multiple-outline',

              children: [
                {
                  title: 'All Past Papers',
                  to: '/past-papers/past-paper-questions',
                  icon: 'mdi-format-list-bulleted'
                },
                {
                  title: 'Manual Paper Entry',
                  to: '/past-papers/past-paper-entry',
                  icon: 'mdi-file-document-edit-outline'
                },
                {
                  title: 'ZIP Paper Import',
                  to: '/past-papers/past-paper-import',
                  icon: 'mdi-folder-zip-outline'
                },
                {
                  title: 'Import History',
                  to: '/past-papers/past-paper-import-history',
                  icon: 'mdi-history',

                  relatedRoutes: [
                    '/past-papers/past-paper-import-review'
                  ]
                }
              ]
            }
          ]
        },

        /* =====================================
           ASSESSMENTS
        ====================================== */
        {
          title: 'ASSESSMENTS',

          items: [
            {
              key: 'quizzes',
              title: 'Quiz Management',
              icon: 'mdi-clipboard-list-outline',

              children: [
                {
                  title: 'Quiz History',
                  to: '/quiz-history',
                  icon: 'mdi-history'
                }
              ]
            }
          ]
        },

        /* =====================================
          ADMINISTRATION
        ====================================== */
        {
          title: 'ADMINISTRATION',

          items: [
            {
              key: 'users',
              title: 'User Management',
              icon: 'mdi-account-group-outline',

              children: [
                {
                  title: 'Registered Users',
                  icon: 'mdi-account-multiple-outline',
                  to: '/users'
                },
                {
                  title: 'Teacher Management',
                  icon: 'mdi-account-school-outline',
                  to: '/teacher'
                }
              ]
            }
          ]
        }
      ]
    }
  },

  computed: {
    isDark () {
      return this.$vuetify.theme.dark
    },

    // Dark mode uses logo1, light mode uses logo2.
    logoSrc () {
      return this.isDark
        ? '/logo/quizlanka-logo1.png'
        : '/logo/quizlanka-logo2.png'
    },

    adminName () {
      const auth = this.$store.state.auth || {}

      return (
        (auth.user && auth.user.name) ||
        'Admin'
      )
    },

    adminInitials () {
      return String(this.adminName || 'Admin')
        .trim()
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(name => name.charAt(0).toUpperCase())
        .join('') || 'A'
    },

    currentNavigation () {
      for (const section of this.navSections) {
        for (const item of section.items) {
          if (item.children) {
            const child = item.children.find(
              child => this.isRouteActive(child)
            )

            if (child) {
              return {
                module: item.title,
                title: child.title
              }
            }
          } else if (this.isRouteActive(item)) {
            return {
              module: null,
              title: item.title
            }
          }
        }
      }

      return null
    },

    currentModule () {
      return this.currentNavigation
        ? this.currentNavigation.module
        : null
    },

    currentPageTitle () {
      const path = this.normalizePath(
        this.$route.path
      )

      const specialPages = {
        '/profile': 'My Profile',

        '/questions/past-paper-import-review':
          'Review Past Paper'
      }

      if (specialPages[path]) {
        return specialPages[path]
      }

      return this.currentNavigation
        ? this.currentNavigation.title
        : 'QuizLanka AI'
    }
  },

  watch: {
    '$route.path' () {
      this.expandActiveGroup()
      this.closeMobileDrawer()
    }
  },

  mounted () {
    this.restoreTheme()
    this.restoreNavigation()

    this.drawer = !this.$vuetify.breakpoint.mobile

    this.expandActiveGroup()
  },

  methods: {
    /* =====================================
       NAVIGATION HELPERS
    ====================================== */

    normalizePath (path) {
      let result = String(path || '')

      try {
        result = decodeURIComponent(result)
      } catch (e) {
        // Keep the original path if decoding fails.
      }

      return result
        .replace(/\/+$/, '')
        .toLowerCase() || '/'
    },

    isRouteActive (item) {
      const current = this.normalizePath(
        this.$route.path
      )

      const paths = [
        item.to,
        ...(item.relatedRoutes || [])
      ]

      return paths.some(
        path => this.normalizePath(path) === current
      )
    },

    groupIsActive (group) {
      return Boolean(
        group.children &&
        group.children.some(
          child => this.isRouteActive(child)
        )
      )
    },

    setGroupOpen (key, value) {
      this.$set(
        this.openGroups,
        key,
        Boolean(value)
      )

      this.saveNavigation()
    },

    expandActiveGroup () {
      for (const section of this.navSections) {
        for (const item of section.items) {
          if (
            item.children &&
            this.groupIsActive(item)
          ) {
            this.$set(
              this.openGroups,
              item.key,
              true
            )
          }
        }
      }

      this.saveNavigation()
    },

    closeMobileDrawer () {
      if (this.$vuetify.breakpoint.mobile) {
        this.drawer = false
      }
    },

    /* =====================================
       SIDEBAR PREFERENCES
    ====================================== */

    restoreNavigation () {
      try {
        const saved = localStorage.getItem(
          'ql-sidebar-groups'
        )

        if (!saved) {
          return
        }

        const parsed = JSON.parse(saved)

        if (
          parsed &&
          typeof parsed === 'object' &&
          !Array.isArray(parsed)
        ) {
          this.openGroups = parsed
        }
      } catch (e) {
        this.openGroups = {}
      }
    },

    saveNavigation () {
      try {
        localStorage.setItem(
          'ql-sidebar-groups',
          JSON.stringify(this.openGroups)
        )
      } catch (e) {
        // Navigation still works without storage.
      }
    },

    /* =====================================
       THEME MANAGEMENT
    ====================================== */

    restoreTheme () {
      let saved = null

      try {
        saved = localStorage.getItem('ql-theme')
      } catch (e) {
        // Fall back to dark mode.
      }

      this.$vuetify.theme.dark = saved
        ? saved === 'dark'
        : true
    },

    toggleTheme () {
      const dark = !this.$vuetify.theme.dark

      this.$vuetify.theme.dark = dark

      try {
        localStorage.setItem(
          'ql-theme',
          dark ? 'dark' : 'light'
        )
      } catch (e) {
        // Theme remains active for this session.
      }
    },

    /* =====================================
       AUTHENTICATION
    ====================================== */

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

<!--
  Global layout fixes (not scoped, so they also reach the pages).
  1. Sticky side panels on pages sit below the top bar instead of under it.
  2. scrollIntoView() on pages no longer hides the target under the top bar.
-->
<style>
html {
  scroll-padding-top: 80px;
}

.admin-main .sidebar {
  top: 80px !important;
}
</style>

<style scoped>
/* ========================================
   SIDEBAR BASE
======================================== */

.admin-drawer {
  background: var(--ql-drawer) !important;
  border-right: 1px solid var(--ql-border) !important;
}

.drawer-brand {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 105px;
  padding: 14px 18px;
  background: transparent;
}

.brand-caption {
  margin-top: 5px;
  font-size: 9px;
  font-weight: 700;
  letter-spacing: 2.6px;
  color: var(--ql-muted);
}

.drawer-divider {
  border-color: var(--ql-border) !important;
}

/* ========================================
   NAVIGATION SECTIONS
======================================== */

.sidebar-navigation {
  padding: 10px 12px 20px !important;
}

.navigation-section {
  margin-bottom: 22px;
}

.navigation-section:last-child {
  margin-bottom: 5px;
}

.section-heading {
  padding: 9px 12px 8px;
  color: var(--ql-faint);
  font-size: 10px;
  font-weight: 700;
  letter-spacing: 1.1px;
  line-height: 1.5;
}

/* ========================================
   MAIN NAVIGATION ITEMS
======================================== */

.nav-item {
  position: relative;
  min-height: 43px !important;
  margin: 3px 0 !important;
  padding: 0 12px !important;
  border-radius: 9px !important;
  color: var(--ql-text-2) !important;
  transition: background .18s ease;
}

.nav-item ::v-deep .v-list-item__title {
  font-size: 13px;
  font-weight: 550;
  letter-spacing: 0;
}

.nav-item:hover {
  background: var(--ql-hover);
}

.nav-item--active {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
}

.nav-item--active::after {
  position: absolute;
  content: '';
  left: 0;
  top: 9px;
  bottom: 9px;
  width: 3px;
  border-radius: 0 3px 3px 0;
  background: var(--ql-accent);
}

.nav-item--active ::v-deep .v-icon,
.nav-item--active ::v-deep .v-list-item__title {
  color: var(--ql-accent) !important;
}

.nav-item--active ::v-deep .v-list-item__title {
  font-weight: 700;
}

/* ========================================
   COLLAPSIBLE MODULES
======================================== */

.nav-group {
  margin: 3px 0;
}

.nav-group ::v-deep .v-list-group__header {
  min-height: 43px !important;
  padding: 0 12px !important;
  border-radius: 9px;
  color: var(--ql-text-2) !important;
  transition: background .18s ease;
}

.nav-group ::v-deep .v-list-group__header:hover {
  background: var(--ql-hover);
}

.nav-group ::v-deep .v-list-group__header::before {
  opacity: 0 !important;
}

.group-icon {
  align-self: center !important;
  min-width: 20px !important;
  margin: 0 12px 0 0 !important;
}

.group-icon .v-icon {
  color: var(--ql-muted) !important;
}

.group-title {
  font-size: 13px !important;
  font-weight: 550 !important;
  letter-spacing: 0;
}

.nav-group ::v-deep .v-list-group__header__append-icon {
  min-width: 16px !important;
  margin: 0 0 0 5px !important;
  align-self: center;
}

.nav-group ::v-deep .v-list-group__header__append-icon .v-icon {
  font-size: 18px;
  color: var(--ql-faint);
}

.nav-group--active ::v-deep .v-list-group__header {
  background: var(--ql-accent-soft) !important;
}

.nav-group--active .group-title,
.nav-group--active .group-icon .v-icon {
  color: var(--ql-accent) !important;
}

.nav-group--active .group-title {
  font-weight: 700 !important;
}

/* ========================================
   CHILD NAVIGATION
======================================== */

.nav-children {
  position: relative;
  margin: 5px 0 8px 22px;
  padding: 0 0 0 12px;
  border-left: 1px solid var(--ql-border-strong);
}

.nav-child {
  position: relative;
  min-height: 37px !important;
  margin: 2px 0 !important;
  padding: 0 10px !important;
  border-radius: 7px !important;
  color: var(--ql-muted) !important;
  transition: all .18s ease;
}

.nav-child ::v-deep .v-list-item__content {
  padding: 8px 0;
}

.nav-child ::v-deep .v-list-item__title {
  font-size: 12.5px;
  font-weight: 500;
  letter-spacing: 0;
  white-space: normal;
  line-height: 1.4;
}

.child-icon {
  min-width: 16px !important;
  align-self: center !important;
  margin: 0 9px 0 0 !important;
}

.child-icon .v-icon {
  color: var(--ql-faint) !important;
}

.nav-child:hover {
  background: var(--ql-hover);
  color: var(--ql-text) !important;
}

.nav-child--active {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
}

.nav-child--active::after {
  position: absolute;
  content: '';
  left: -13px;
  top: 7px;
  bottom: 7px;
  width: 2px;
  border-radius: 2px;
  background: var(--ql-accent);
}

.nav-child--active ::v-deep .v-list-item__title {
  font-weight: 700;
  color: var(--ql-accent) !important;
}

.nav-child--active .child-icon .v-icon {
  color: var(--ql-accent) !important;
}

.nav-child--active::before,
.nav-item--active::before {
  opacity: 0 !important;
}

/* ========================================
   SIDEBAR FOOTER
======================================== */

.drawer-footer {
  padding: 12px;
  background: var(--ql-drawer);
  border-top: 1px solid var(--ql-border);
}

.profile-item {
  min-height: 58px !important;
  padding: 9px 10px !important;
  border: 1px solid var(--ql-border);
  border-radius: 10px;
  background: var(--ql-subtle);
}

.profile-item:hover {
  background: var(--ql-hover);
}

.profile-avatar {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
  border: 1px solid var(--ql-accent-border);
  font-size: 12px;
  font-weight: 750;
}

.profile-name {
  color: var(--ql-text) !important;
  font-size: 12.5px !important;
  font-weight: 650;
}

.profile-role {
  color: var(--ql-muted) !important;
  font-size: 11px !important;
  margin-top: 3px;
}

.profile-arrow {
  color: var(--ql-faint) !important;
}

.drawer-footer-caption {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 7px;
  margin-top: 12px;
  font-size: 10px;
  color: var(--ql-faint);
}

.workspace-dot {
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: var(--ql-accent);
}

/* ========================================
   TOP APP BAR
   Always solid, so page content never shows
   through it while scrolling.
======================================== */

.admin-appbar {
  z-index: 6 !important;
  border-bottom: 1px solid var(--ql-border, rgba(148, 163, 184, 0.2)) !important;
}

.admin-appbar.theme--dark {
  background: #0B1120 !important;
}

.admin-appbar.theme--light {
  background: #FFFFFF !important;
}

.appbar-page {
  display: flex;
  flex-direction: column;
  justify-content: center;
  min-width: 0;
}

.appbar-breadcrumb {
  display: flex;
  align-items: center;
  gap: 4px;
  color: var(--ql-muted);
  font-size: 10px;
  font-weight: 500;
  margin-bottom: 3px;
  white-space: nowrap;
}

.appbar-breadcrumb .v-icon {
  color: var(--ql-faint) !important;
}

.appbar-title {
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 16px;
  font-weight: 650;
  color: var(--ql-text);
  white-space: nowrap;
  overflow: hidden;
  text-overflow: ellipsis;
}

.appbar-divider {
  border-color: var(--ql-border) !important;
}

/* ========================================
   ACCOUNT & THEME
======================================== */

.theme-btn {
  color: var(--ql-text-2) !important;
}

.theme-btn:hover {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
}

.account-btn {
  height: 43px !important;
  min-width: 0 !important;
  padding: 0 8px !important;
  color: var(--ql-text-2) !important;
  border-radius: 9px;
  text-transform: none;
  letter-spacing: 0;
}

.account-name {
  font-size: 12px;
  font-weight: 600;
}

.account-menu {
  padding: 6px !important;
  background: var(--ql-surface-solid) !important;
  border: 1px solid var(--ql-border);
}

.account-menu-header {
  padding: 12px 10px;
}

.account-menu ::v-deep .v-list-item {
  border-radius: 7px;
}

.account-menu ::v-deep .v-list-item__title {
  font-size: 13px;
}

.account-menu ::v-deep .v-list-item__icon {
  margin-right: 12px;
}

.logout-text {
  color: var(--ql-red) !important;
}

/* ========================================
   MAIN WORKSPACE
======================================== */

.admin-main {
  background: var(--ql-main-bg);
  min-height: 100vh;
}

/* ========================================
   SIDEBAR SCROLLBAR
======================================== */

.admin-drawer ::v-deep .v-navigation-drawer__content {
  scrollbar-width: thin;
  scrollbar-color: var(--ql-border-strong) transparent;
}

.admin-drawer ::v-deep .v-navigation-drawer__content::-webkit-scrollbar {
  width: 4px;
}

.admin-drawer ::v-deep .v-navigation-drawer__content::-webkit-scrollbar-thumb {
  background: var(--ql-border-strong);
  border-radius: 8px;
}

.admin-drawer ::v-deep .v-navigation-drawer__content::-webkit-scrollbar-track {
  background: transparent;
}

/* ========================================
   RESPONSIVE
======================================== */

@media (max-width: 600px) {
  .appbar-breadcrumb {
    display: none;
  }

  .appbar-title {
    font-size: 14px;
  }

  .account-btn {
    padding: 0 4px !important;
  }

  .drawer-brand {
    min-height: 95px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .nav-item,
  .nav-child,
  .nav-group ::v-deep .v-list-group__header {
    transition: none;
  }
}
</style>
