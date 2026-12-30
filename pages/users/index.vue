<template>
  <div class="users-page">
    <header class="head">
      <div>
        <h1>Registered users</h1>
        <p>School students and government exam candidates. Open a profile to see how they are doing.</p>
      </div>
      <v-btn outlined :loading="loading" @click="refreshPage">
        <v-icon left small>
          mdi-refresh
        </v-icon>Refresh
      </v-btn>
    </header>

    <v-alert v-if="error" type="error" text dense>
      {{ error }}
      <v-btn small text color="error" :disabled="loading" @click="refreshPage">
        Try again
      </v-btn>
    </v-alert>

    <div class="stats">
      <component
        :is="tile.category !== undefined ? 'button' : 'div'"
        v-for="tile in statTiles"
        :key="tile.label"
        class="stat"
        :class="{ active: tile.category !== undefined && filters.category === tile.category }"
        :type="tile.category !== undefined ? 'button' : null"
        :aria-pressed="tile.category !== undefined ? String(filters.category === tile.category) : null"
        @click="selectCategory(tile.category)"
      >
        <v-icon small :class="tile.tone">
          {{ tile.icon }}
        </v-icon>
        <strong>{{ formatNumber(tile.value) }}</strong>
        <span>{{ tile.label }}</span>
      </component>
    </div>

    <v-card flat class="panel">
      <v-tabs v-model="activeTab" background-color="transparent" show-arrows @change="changeCategory">
        <v-tab>All users</v-tab>
        <v-tab>School students</v-tab>
        <v-tab>Government candidates</v-tab>
      </v-tabs>
      <v-divider />

      <div class="filters">
        <v-text-field
          v-model="filters.search"
          outlined
          dense
          clearable
          hide-details
          prepend-inner-icon="mdi-magnify"
          label="Search name, email or phone"
          @input="debouncedSearch"
          @keyup.enter="applyFilters"
        />
        <v-select
          v-model="filters.medium"
          :items="mediums"
          label="Medium"
          outlined
          dense
          clearable
          hide-details
          @change="applyFilters"
        />
        <v-autocomplete
          v-model="filters.district"
          :items="districts"
          label="District"
          outlined
          dense
          clearable
          hide-details
          @change="applyFilters"
        />
      </div>

      <div class="result-bar" aria-live="polite">
        <span>{{ formatNumber(totalUsers) }} matching {{ totalUsers === 1 ? 'user' : 'users' }}</span>
        <v-chip v-if="filters.medium" small close @click:close="filters.medium = null; applyFilters()">
          {{ filters.medium }}
        </v-chip>
        <v-chip v-if="filters.district" small close @click:close="filters.district = null; applyFilters()">
          {{ filters.district }}
        </v-chip>
        <v-btn v-if="hasActiveFilters" small text color="primary" @click="resetFilters">
          Clear filters
        </v-btn>
      </div>

      <v-data-table
        :headers="headers"
        :items="users"
        :loading="loading"
        :server-items-length="totalUsers"
        :options.sync="tableOptions"
        :footer-props="{ 'items-per-page-options': [10, 20, 50, 100], 'items-per-page-text': 'Users per page' }"
        item-key="id"
        class="table"
        loading-text="Loading registered users…"
        @click:row="openRow"
      >
        <template #[`item.name`]="{ item }">
          <div class="user">
            <span class="avatar">{{ getInitials(item.name) }}</span>
            <div>
              <strong>{{ item.name }}</strong>
              <small>{{ getContact(item) }}</small>
            </div>
          </div>
        </template>
        <template #[`item.user_category`]="{ item }">
          <span class="pill" :class="isStudent(item) ? 'violet' : 'cyan'">{{ isStudent(item) ? 'Student' : 'Gov. candidate' }}</span>
        </template>
        <template #[`item.education`]="{ item }">
          <div>
            {{ getEducation(item) }}
            <small v-if="isStudent(item) && item.al_stream">{{ formatStream(item.al_stream) }}</small>
          </div>
        </template>
        <template #[`item.preferred_medium`]="{ item }">
          {{ item.preferred_medium || '—' }}
        </template>
        <template #[`item.district`]="{ item }">
          {{ item.district || '—' }}
        </template>
        <template #[`item.quizzes`]="{ item }">
          {{ getStat(item, 'completed_quizzes') }}
        </template>
        <template #[`item.created_at`]="{ item }">
          {{ formatDate(item.created_at) }}
        </template>
        <template #[`item.actions`]="{ item }">
          <v-btn
            icon
            small
            color="primary"
            :aria-label="'View ' + item.name"
            title="View user details"
            @click.stop="viewUser(item.id)"
          >
            <v-icon small>
              mdi-eye-outline
            </v-icon>
          </v-btn>
        </template>
        <template #no-data>
          <div class="empty">
            <v-icon size="44">
              mdi-account-search-outline
            </v-icon>
            <strong>{{ hasActiveFilters ? 'No users match these filters' : 'No registered users yet' }}</strong>
            <span>{{ hasActiveFilters ? 'Try a different search or clear the filters.' : 'Users appear here once they sign up.' }}</span>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <v-dialog
      :value="detailsDialog"
      max-width="760"
      scrollable
      :fullscreen="$vuetify.breakpoint.xsOnly"
      @input="value => !value && closeDetails()"
    >
      <v-card class="details-card">
        <v-card-title>
          User details<v-spacer />
          <v-btn icon aria-label="Close" @click="closeDetails">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>
        <v-divider />
        <v-card-text class="pt-5">
          <div v-if="loadingDetails" class="empty">
            <v-progress-circular indeterminate :color="spinnerColor" />
            <span>Loading user details…</span>
          </div>
          <v-alert v-else-if="detailsError" type="error" text>
            {{ detailsError }}
          </v-alert>
          <template v-else-if="selectedUser">
            <div class="user profile">
              <span class="avatar">{{ getInitials(selectedUser.name) }}</span>
              <div>
                <strong>{{ selectedUser.name }}</strong>
                <small>User #{{ selectedUser.id }}</small>
                <span class="pill" :class="isStudent(selectedUser) ? 'violet' : 'cyan'">{{ selectedUser.user_category }}</span>
              </div>
            </div>

            <div class="performance">
              <div v-for="tile in performanceTiles" :key="tile.label">
                <v-icon small color="primary">
                  {{ tile.icon }}
                </v-icon>
                <strong>{{ tile.value }}</strong>
                <small>{{ tile.label }}</small>
              </div>
            </div>

            <section
              v-for="group in [
                { title: 'Personal information', fields: personalFields },
                { title: 'Education', fields: educationFields },
                { title: 'Quiz performance', fields: quizFields }
              ]"
              :key="group.title"
            >
              <h3>{{ group.title }}</h3>
              <dl>
                <div v-for="field in group.fields" :key="field.label">
                  <dt>{{ field.label }}</dt>
                  <dd>{{ field.value }}</dd>
                </div>
              </dl>
            </section>

            <section>
              <h3>Subscription</h3>
              <p v-if="!selectedUser.subscription">
                No subscription found for this user.
              </p>
              <dl v-else>
                <div>
                  <dt>Status</dt>
                  <dd><span class="pill" :class="subscriptionTone(selectedUser.subscription.status)">{{ selectedUser.subscription.status || 'Unknown' }}</span></dd>
                </div>
                <div>
                  <dt>Expiry date</dt>
                  <dd>{{ formatDate(selectedUser.subscription.expires_at) }}</dd>
                </div>
              </dl>
            </section>
          </template>
        </v-card-text>
      </v-card>
    </v-dialog>
  </div>
</template>

<script>
export default {
  middleware: 'auth',

  data () {
    return {
      loading: false,
      loadingDetails: false,
      error: '',
      detailsError: '',

      users: [],
      totalUsers: 0,

      activeTab: 0,
      detailsDialog: false,
      selectedUser: null,

      searchTimer: null,
      requestId: 0,
      detailsRequestId: 0,
      statisticsRequestId: 0,
      initialized: false,

      statistics: {
        total_users: 0,
        total_students: 0,
        total_government_candidates: 0,
        new_this_month: 0,
        new_today: 0,
        recently_active_users: 0
      },

      filters: {
        category: null,
        search: '',
        medium: null,
        district: null
      },

      tableOptions: {
        page: 1,
        itemsPerPage: 20,
        sortBy: ['created_at'],
        sortDesc: [true]
      },

      mediums: [
        'Sinhala',
        'English',
        'Tamil'
      ],

      districts: [
        'Ampara',
        'Anuradhapura',
        'Badulla',
        'Batticaloa',
        'Colombo',
        'Galle',
        'Gampaha',
        'Hambantota',
        'Jaffna',
        'Kalutara',
        'Kandy',
        'Kegalle',
        'Kilinochchi',
        'Kurunegala',
        'Mannar',
        'Matale',
        'Matara',
        'Monaragala',
        'Mullaitivu',
        'Nuwara Eliya',
        'Polonnaruwa',
        'Puttalam',
        'Ratnapura',
        'Trincomalee',
        'Vavuniya'
      ],

      headers: [
        {
          text: 'User',
          value: 'name',
          sortable: true
        },
        {
          text: 'Category',
          value: 'user_category',
          sortable: false
        },
        {
          text: 'Grade / Exam',
          value: 'education',
          sortable: false
        },
        {
          text: 'Medium',
          value: 'preferred_medium',
          sortable: false
        },
        {
          text: 'District',
          value: 'district',
          sortable: false
        },
        {
          text: 'Quizzes',
          value: 'quizzes',
          sortable: false,
          align: 'center'
        },
        {
          text: 'Registered',
          value: 'created_at',
          sortable: true
        },
        {
          text: 'Actions',
          value: 'actions',
          sortable: false,
          align: 'center'
        }
      ]
    }
  },

  computed: {
    statTiles () {
      return [
        {
          label: 'Total registered users',
          value: this.statistics.total_users,
          icon: 'mdi-account-group-outline',
          tone: 'tone-blue',
          category: null
        },
        {
          label: 'School students',
          value: this.statistics.total_students,
          icon: 'mdi-school-outline',
          tone: 'tone-violet',
          category: 'student'
        },
        {
          label: 'Government candidates',
          value: this.statistics.total_government_candidates,
          icon: 'mdi-briefcase-outline',
          tone: 'tone-cyan',
          category: 'gov_exam'
        },
        {
          label: 'Active subscriptions',
          value: this.statistics.active_subscriptions,
          icon: 'mdi-credit-card-check-outline',
          tone: 'tone-emerald'
        },
        {
          label: 'New this month',
          value: this.statistics.new_this_month,
          icon: 'mdi-account-plus-outline',
          tone: 'tone-green'
        },
        {
          label: 'New today',
          value: this.statistics.new_today,
          icon: 'mdi-calendar-today',
          tone: 'tone-amber'
        },
        {
          label: 'Recently active',
          value: this.statistics.recently_active_users,
          icon: 'mdi-pulse',
          tone: 'tone-pink'
        }
      ]
    },

    hasActiveFilters () {
      const f = this.filters

      return Boolean(
        f.category ||
        (f.search && String(f.search).trim()) ||
        f.medium ||
        f.district
      )
    },

    spinnerColor () {
      return this.$vuetify.theme.dark ? '#22D3EE' : '#0E7490'
    },

    performanceTiles () {
      const user = this.selectedUser

      return [
        {
          label: 'Completed quizzes',
          icon: 'mdi-clipboard-check-outline',
          value: this.getStat(user, 'completed_quizzes')
        },
        {
          label: 'Average score',
          icon: 'mdi-chart-line',
          value: this.formatPercentage(
            this.getStat(user, 'average_percentage')
          )
        },
        {
          label: 'Total XP',
          icon: 'mdi-lightning-bolt-outline',
          value: this.formatNumber(
            this.getStat(user, 'xp')
          )
        },
        {
          label: 'Current level',
          icon: 'mdi-trophy-outline',
          value: this.getStat(user, 'level', 1)
        }
      ]
    },

    personalFields () {
      const user = this.selectedUser

      if (!user) {
        return []
      }

      return [
        {
          label: 'Full name',
          value: user.name
        },
        {
          label: 'Email address',
          value: this.getEmail(user)
        },
        {
          label: 'Phone number',
          value: user.phone || 'Not provided'
        },
        {
          label: 'District',
          value: user.district || 'Not provided'
        },
        {
          label: 'Registered date',
          value: this.formatDateTime(user.created_at)
        },
        {
          label: 'Last activity',
          value: user.last_seen_at
            ? this.formatDateTime(user.last_seen_at)
            : 'No activity recorded'
        }
      ]
    },

    educationFields () {
      const user = this.selectedUser

      if (!user) {
        return []
      }

      const fields = [
        {
          label: 'User category',
          value: user.user_category
        },
        {
          label: 'Preferred medium',
          value: user.preferred_medium || 'Not provided'
        }
      ]

      if (this.isStudent(user)) {
        fields.push(
          {
            label: 'Grade',
            value: user.grade
              ? user.grade.name
              : 'Not selected'
          },
          {
            label: 'School',
            value: user.school_record
              ? user.school_record.name
              : user.school || 'Not provided'
          },
          {
            label: 'Target exam',
            value: user.target_exam || 'Not selected'
          }
        )

        if (user.al_stream) {
          fields.push({
            label: 'A/L stream',
            value: this.formatStream(user.al_stream)
          })
        }
      } else {
        fields.push({
          label: 'Government examination',
          value: this.getEducation(user)
        })
      }

      return fields
    },

    quizFields () {
      const user = this.selectedUser

      return [
        {
          label: 'Correct answers',
          value: this.getStat(user, 'correct_answers')
        },
        {
          label: 'Wrong answers',
          value: this.getStat(user, 'wrong_answers')
        },
        {
          label: 'Current streak',
          value: this.getStat(user, 'current_streak')
        },
        {
          label: 'Longest streak',
          value: this.getStat(user, 'longest_streak')
        },
        {
          label: 'National rank',
          value: this.getStat(user, 'national_rank', 'Not ranked')
        },
        {
          label: 'District rank',
          value: this.getStat(user, 'district_rank', 'Not ranked')
        }
      ]
    }
  },

  watch: {
    tableOptions: {
      deep: true,
      handler () {
        if (this.initialized) {
          this.loadUsers()
        }
      }
    }
  },

  mounted () {
    const category = this.$route.query.category

    if (category === 'student') {
      this.filters.category = 'student'
      this.activeTab = 1
    } else if (category === 'gov_exam') {
      this.filters.category = 'gov_exam'
      this.activeTab = 2
    }

    this.$nextTick(() => {
      this.initialized = true
      this.refreshPage()
    })
  },

  beforeDestroy () {
    clearTimeout(this.searchTimer)

    this.requestId++
    this.detailsRequestId++
    this.statisticsRequestId++
  },

  methods: {
    async refreshPage () {
      await Promise.all([
        this.loadStatistics(),
        this.loadUsers()
      ])
    },

    async loadStatistics () {
      const request = ++this.statisticsRequestId

      try {
        const response = await this.$axios.get(
          '/admin/users/statistics'
        )

        if (request !== this.statisticsRequestId) {
          return
        }

        this.statistics = response.data.data
      } catch (error) {
        if (request === this.statisticsRequestId) {
          this.error = this.getErrorMessage(
            error,
            'Unable to load user statistics.'
          )
        }
      }
    },

    async loadUsers () {
      const request = ++this.requestId

      this.loading = true
      this.error = ''

      try {
        const sortBy =
          this.tableOptions.sortBy[0] || 'created_at'

        const sortDirection =
          this.tableOptions.sortBy.length
            ? (this.tableOptions.sortDesc[0] ? 'desc' : 'asc')
            : 'desc'

        const params = {
          page: this.tableOptions.page,
          per_page: this.tableOptions.itemsPerPage,
          sort_by: sortBy,
          sort_direction: sortDirection
        }

        Object.keys(this.filters).forEach((key) => {
          const value = this.filters[key]

          if (value !== null && value !== '') {
            params[key] = value
          }
        })

        const response = await this.$axios.get(
          '/admin/users',
          { params }
        )

        if (request !== this.requestId) {
          return
        }

        const result = response.data.data

        this.users = result.data || []
        this.totalUsers = Number(result.total || 0)
      } catch (error) {
        if (request === this.requestId) {
          this.users = []
          this.totalUsers = 0

          this.error = this.getErrorMessage(
            error,
            'Unable to load registered users.'
          )
        }
      } finally {
        if (request === this.requestId) {
          this.loading = false
        }
      }
    },

    selectCategory (category) {
      if (category === undefined) {
        return
      }

      const index = category === 'student'
        ? 1
        : category === 'gov_exam'
          ? 2
          : 0

      if (this.activeTab !== index) {
        this.activeTab = index
      }
    },

    changeCategory (index) {
      const categories = [
        null,
        'student',
        'gov_exam'
      ]

      const category = categories[index] || null

      if (this.filters.category === category) {
        return
      }

      this.filters.category = category

      if (this.initialized) {
        this.applyFilters()
      }
    },

    applyFilters () {
      clearTimeout(this.searchTimer)

      if (this.tableOptions.page !== 1) {
        this.tableOptions.page = 1
      } else {
        this.loadUsers()
      }
    },

    debouncedSearch () {
      clearTimeout(this.searchTimer)

      this.searchTimer = setTimeout(() => {
        this.applyFilters()
      }, 400)
    },

    resetFilters () {
      clearTimeout(this.searchTimer)

      this.filters = {
        category: null,
        search: '',
        medium: null,
        district: null
      }

      this.activeTab = 0
      this.applyFilters()
    },

    openRow (row) {
      if (row && row.id) {
        this.viewUser(row.id)
      }
    },

    async viewUser (id) {
      const request = ++this.detailsRequestId

      this.detailsDialog = true
      this.loadingDetails = true
      this.selectedUser = null
      this.detailsError = ''

      try {
        const response = await this.$axios.get(
          `/admin/users/${id}`
        )

        if (request === this.detailsRequestId) {
          this.selectedUser = response.data.data
        }
      } catch (error) {
        if (request === this.detailsRequestId) {
          this.detailsError = this.getErrorMessage(
            error,
            'Unable to load user details.'
          )
        }
      } finally {
        if (request === this.detailsRequestId) {
          this.loadingDetails = false
        }
      }
    },

    closeDetails () {
      this.detailsRequestId++
      this.detailsDialog = false
      this.selectedUser = null
      this.loadingDetails = false
      this.detailsError = ''
    },

    isStudent (user) {
      return user &&
        user.user_category === 'Student'
    },

    getEducation (user) {
      if (!user) {
        return 'Not selected'
      }

      if (this.isStudent(user)) {
        return user.grade
          ? user.grade.name
          : 'Not selected'
      }

      const exam = user.government_exam

      if (!exam) {
        return 'Not selected'
      }

      const name = exam.name || exam.title

      if (typeof name === 'string') {
        return name
      }

      if (name && typeof name === 'object') {
        return name.en || name.si || name.ta ||
          'Exam #' + exam.id
      }

      return 'Exam #' + exam.id
    },

    getInitials (name) {
      return String(name || 'U')
        .trim()
        .split(/\s+/)
        .slice(0, 2)
        .map(word => word.charAt(0).toUpperCase())
        .join('')
    },

    isGeneratedEmail (email) {
      return String(email || '')
        .toLowerCase()
        .endsWith('@phone.quizlanka.lk')
    },

    getEmail (user) {
      if (!user.email ||
          this.isGeneratedEmail(user.email)) {
        return 'Not provided'
      }

      return user.email
    },

    getContact (user) {
      if (user.phone) {
        return user.phone
      }

      return this.getEmail(user)
    },

    getStat (user, key, fallback = 0) {
      if (!user || !user.statistics) {
        return fallback
      }

      const value = user.statistics[key]

      return value === null || value === undefined
        ? fallback
        : value
    },

    subscriptionTone (status) {
      const value = String(status || '').toLowerCase()

      if (['active', 'paid', 'trial'].includes(value)) {
        return 'dialog-pill-green'
      }

      if (['expired', 'cancelled', 'canceled', 'failed'].includes(value)) {
        return 'dialog-pill-red'
      }

      return 'dialog-pill-neutral'
    },

    formatStream (stream) {
      const streams = {
        bio: 'Biological Science',
        maths: 'Physical Science',
        technology: 'Technology',
        commerce: 'Commerce',
        arts: 'Arts'
      }

      return streams[stream] || stream || '—'
    },

    formatNumber (value) {
      return Number(value || 0).toLocaleString('en-LK')
    },

    formatPercentage (value) {
      return Number(value || 0).toFixed(2) + '%'
    },

    formatDate (value) {
      if (!value) {
        return '—'
      }

      const date = new Date(value)

      if (isNaN(date.getTime())) {
        return '—'
      }

      return date.toLocaleDateString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        timeZone: 'Asia/Colombo'
      })
    },

    formatDateTime (value) {
      if (!value) {
        return '—'
      }

      const date = new Date(value)

      if (isNaN(date.getTime())) {
        return '—'
      }

      return date.toLocaleString('en-GB', {
        day: '2-digit',
        month: 'short',
        year: 'numeric',
        hour: '2-digit',
        minute: '2-digit',
        timeZone: 'Asia/Colombo'
      })
    },

    getErrorMessage (error, fallback) {
      if (
        error.response &&
        error.response.status === 403
      ) {
        return 'You do not have permission to access user information.'
      }

      return fallback
    }
  }
}
</script>

<style scoped>
.users-page, .details-card {
  --surface: #fff; --soft: #f3f6fa; --line: #dce3ec; --ink: #142033; --dim: #566579;
  --accent: #0e7490; --violet: #6d28d9; --green: #047857; --red: #b91c1c;
}
.theme--dark .users-page, .theme--dark .details-card {
  --surface: #151e30; --soft: #1e293e; --line: #303c55; --ink: #eef2f8; --dim: #a1aec4;
  --accent: #22d3ee; --violet: #b9a2ff; --green: #4ade9f; --red: #ff8b8b;
}
.users-page { color: var(--ink); max-width: 1440px; margin: 0 auto; }
.head { display: flex; justify-content: space-between; align-items: center; flex-wrap: wrap; gap: 16px; margin-bottom: 20px; }
h1 { font-size: 28px; line-height: 1.2; }
.head p { color: var(--dim); margin: 6px 0 0; }

.stats { display: grid; grid-template-columns: repeat(auto-fit, minmax(150px, 1fr)); gap: 10px; margin-bottom: 20px; }
.stat { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 14px; text-align: left; background: var(--surface); border: 1px solid var(--line); border-radius: 12px; color: var(--ink); }
button.stat:hover, button.stat:focus-visible, .stat.active { border-color: var(--accent); }
.stat.active { box-shadow: inset 0 -3px var(--accent); }
.stat strong { font-size: 24px; font-variant-numeric: tabular-nums; }
.stat span, small { color: var(--dim); font-size: 12px; }
.stat .v-icon { color: var(--accent); }

.panel, .details-card { background: var(--surface) !important; color: var(--ink) !important; }
.panel { border: 1px solid var(--line); border-radius: 14px !important; overflow: hidden; }
.filters { display: grid; grid-template-columns: 2fr 1fr 1fr; gap: 12px; padding: 16px 16px 8px; }
.result-bar { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; min-height: 40px; padding: 0 16px 8px; font-size: 13px; color: var(--dim); }
.table { background: transparent !important; color: var(--ink) !important; }
.table ::v-deep th { background: var(--soft); color: var(--dim) !important; white-space: nowrap; }
.table ::v-deep tbody tr { cursor: pointer; }
.table ::v-deep tbody tr:hover { background: var(--soft) !important; }

.user { display: flex; align-items: center; gap: 12px; padding: 8px 0; }
.user strong, .user small, .table small { display: block; overflow-wrap: anywhere; }
.avatar { display: grid; place-items: center; flex: none; width: 38px; height: 38px; border-radius: 50%; background: var(--soft); color: var(--accent); font-weight: 700; }
.profile .avatar { width: 64px; height: 64px; font-size: 22px; }
.profile strong { font-size: 20px; }
.pill { display: inline-block; padding: 3px 10px; border: 1px solid currentColor; border-radius: 99px; font-size: 12px; font-weight: 600; white-space: nowrap; text-transform: capitalize; }
.violet { color: var(--violet); }
.cyan { color: var(--accent); }
.dialog-pill-green { color: var(--green); }
.dialog-pill-red { color: var(--red); }
.dialog-pill-neutral { color: var(--dim); }
.empty { display: flex; flex-direction: column; align-items: center; gap: 8px; padding: 40px 16px; }

.performance { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; margin: 20px 0; }
.performance > div { display: flex; flex-direction: column; align-items: flex-start; gap: 4px; padding: 12px; border-radius: 10px; background: var(--soft); }
.performance strong { font-size: 22px; }
h3 { font-size: 15px; margin: 20px 0 4px; }
dl { display: grid; grid-template-columns: 1fr 1fr; column-gap: 24px; }
dl > div { padding: 10px 0; border-bottom: 1px solid var(--line); }
dt { font-size: 12px; color: var(--dim); }
dd { font-weight: 600; overflow-wrap: anywhere; }

@media (max-width: 700px) {
  .filters, dl { grid-template-columns: 1fr; }
  .performance { grid-template-columns: 1fr 1fr; }
  h1 { font-size: 23px; }
}
</style>
