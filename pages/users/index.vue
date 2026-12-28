<template>
  <div class="users-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <div class="page-eyebrow">
          USER MANAGEMENT
        </div>

        <h1 class="page-title">
          Registered users
        </h1>

        <p class="page-subtitle">
          Everyone who has signed up: school students and government exam candidates. Search, filter, and open a profile to see how they are doing.
        </p>
      </div>

      <v-btn
        outlined
        class="ghost-btn"
        :loading="loading"
        @click="refreshPage"
      >
        <v-icon left size="18">
          mdi-refresh
        </v-icon>
        Refresh
      </v-btn>
    </div>

    <v-alert
      v-if="error"
      type="error"
      text
      dense
      class="mb-5"
    >
      <div class="d-flex align-center flex-wrap">
        <span>{{ error }}</span>
        <v-spacer />
        <v-btn small text color="error" :disabled="loading" @click="refreshPage">
          Try again
        </v-btn>
      </div>
    </v-alert>

    <!-- ============ STATISTICS ============ -->
    <div class="stats-grid mb-5">
      <div
        v-for="tile in statTiles"
        :key="tile.label"
        class="stat-card"
        :class="{
          'stat-clickable': tile.category !== undefined,
          'stat-active': tile.category !== undefined && filters.category === tile.category
        }"
        :role="tile.category !== undefined ? 'button' : null"
        :tabindex="tile.category !== undefined ? 0 : null"
        :aria-pressed="tile.category !== undefined ? String(filters.category === tile.category) : null"
        @click="selectCategory(tile.category)"
        @keyup.enter="selectCategory(tile.category)"
      >
        <div class="stat-top">
          <div class="stat-icon" :class="tile.tone">
            <v-icon size="19">
              {{ tile.icon }}
            </v-icon>
          </div>

          <v-icon v-if="tile.category !== undefined" size="15" class="stat-arrow">
            mdi-arrow-top-right
          </v-icon>
        </div>

        <div class="stat-value">
          {{ formatNumber(tile.value) }}
        </div>

        <div class="stat-label">
          {{ tile.label }}
        </div>
      </div>
    </div>

    <!-- ============ USERS TABLE ============ -->
    <v-card flat class="panel-card">
      <div class="card-head">
        <div>
          <div class="card-title">
            All registered users
          </div>

          <div class="card-subtitle">
            {{ formatNumber(totalUsers) }} matching
            {{ totalUsers === 1 ? 'record' : 'records' }}
          </div>
        </div>
      </div>

      <!-- CATEGORY TABS -->
      <div class="px-4">
        <v-tabs
          v-model="activeTab"
          background-color="transparent"
          class="users-tabs"
          show-arrows
          @change="changeCategory"
        >
          <v-tab>All users</v-tab>
          <v-tab>School students</v-tab>
          <v-tab>Government candidates</v-tab>
        </v-tabs>
      </div>

      <v-divider class="divider" />

      <!-- FILTERS -->
      <v-card-text>
        <v-row dense>
          <v-col cols="12" md="5">
            <v-text-field
              v-model="filters.search"
              outlined
              dense
              clearable
              hide-details
              class="field"
              prepend-inner-icon="mdi-magnify"
              placeholder="Search name, email or phone"
              @input="debouncedSearch"
              @keyup.enter="applyFilters"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="filters.medium"
              :items="mediums"
              label="Medium"
              outlined
              dense
              clearable
              hide-details
              class="field"
              @change="applyFilters"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="filters.district"
              :items="districts"
              label="District"
              outlined
              dense
              clearable
              hide-details
              class="field"
              @change="applyFilters"
            />
          </v-col>

          <v-col cols="12" md="1">
            <v-btn
              outlined
              block
              height="40"
              class="ghost-btn reset-btn"
              title="Reset filters"
              aria-label="Reset filters"
              :disabled="!hasActiveFilters"
              @click="resetFilters"
            >
              <v-icon size="20">
                mdi-filter-remove-outline
              </v-icon>
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>

      <!-- DATA TABLE -->
      <v-data-table
        :headers="headers"
        :items="users"
        :loading="loading"
        :server-items-length="totalUsers"
        :options.sync="tableOptions"
        :footer-props="{
          'items-per-page-options': [10, 20, 50, 100],
          'items-per-page-text': 'Users per page'
        }"
        item-key="id"
        class="users-table"
        loading-text="Loading registered users…"
        @click:row="openRow"
      >
        <!-- USER -->
        <template #[`item.name`]="{ item }">
          <div class="user-cell">
            <div class="user-avatar">
              {{ getInitials(item.name) }}
            </div>

            <div>
              <div class="user-name">
                {{ item.name }}
              </div>

              <div class="user-meta">
                {{ getContact(item) }}
              </div>
            </div>
          </div>
        </template>

        <!-- CATEGORY -->
        <template #[`item.user_category`]="{ item }">
          <span
            class="category-pill"
            :class="isStudent(item) ? 'pill-student' : 'pill-gov'"
          >
            {{ isStudent(item) ? 'Student' : 'Gov. candidate' }}
          </span>
        </template>

        <!-- GRADE OR EXAM -->
        <template #[`item.education`]="{ item }">
          <div class="cell-main">
            {{ getEducation(item) }}
          </div>

          <div
            v-if="isStudent(item) && item.al_stream"
            class="user-meta"
          >
            {{ formatStream(item.al_stream) }}
          </div>
        </template>

        <!-- MEDIUM -->
        <template #[`item.preferred_medium`]="{ item }">
          <span
            class="medium-pill"
            :class="{ 'is-empty': !item.preferred_medium }"
          >
            {{ item.preferred_medium || 'Not provided' }}
          </span>
        </template>

        <!-- DISTRICT -->
        <template #[`item.district`]="{ item }">
          <span class="cell-main">{{ item.district || '—' }}</span>
        </template>

        <!-- QUIZZES -->
        <template #[`item.quizzes`]="{ item }">
          <span class="quiz-count">{{ getStat(item, 'completed_quizzes') }}</span>
        </template>

        <!-- REGISTERED DATE -->
        <template #[`item.created_at`]="{ item }">
          <div class="cell-main">
            {{ formatDate(item.created_at) }}
          </div>
        </template>

        <!-- ACTIONS -->
        <template #[`item.actions`]="{ item }">
          <v-tooltip bottom>
            <template #activator="{ on, attrs }">
              <v-btn
                icon
                small
                class="view-btn"
                aria-label="View user details"
                v-bind="attrs"
                v-on="on"
                @click.stop="viewUser(item.id)"
              >
                <v-icon size="21">
                  mdi-eye-outline
                </v-icon>
              </v-btn>
            </template>

            <span>View user details</span>
          </v-tooltip>
        </template>

        <!-- EMPTY -->
        <template #no-data>
          <div class="empty-state">
            <v-icon size="44" class="empty-icon">
              mdi-account-search-outline
            </v-icon>
            <div class="empty-title">
              {{ hasActiveFilters ? 'No users match these filters' : 'No registered users yet' }}
            </div>
            <div class="empty-text">
              {{ hasActiveFilters ? 'Try a different search or clear the filters.' : 'Users will appear here once they sign up.' }}
            </div>
            <v-btn
              v-if="hasActiveFilters"
              small
              text
              class="link-btn mt-2"
              @click="resetFilters"
            >
              Clear filters
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ USER DETAILS DIALOG ============ -->
    <v-dialog
      v-model="detailsDialog"
      max-width="850"
      scrollable
      overlay-opacity="0.75"
      content-class="details-dialog-content"
    >
      <v-card class="details-card">
        <div class="dialog-head">
          <div>
            <div class="dialog-title">
              User details
            </div>

            <div class="dialog-subtitle">
              Profile and learning performance
            </div>
          </div>

          <v-btn icon class="dialog-close-btn" aria-label="Close" @click="closeDetails">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </div>

        <div class="dialog-divider" />

        <v-card-text class="pa-6 details-body">
          <div v-if="loadingDetails" class="dialog-loading">
            <v-progress-circular
              indeterminate
              :color="spinnerColor"
              size="38"
            />

            <div class="mt-3">
              Loading user details…
            </div>
          </div>

          <v-alert
            v-else-if="detailsError"
            type="error"
            text
          >
            {{ detailsError }}
          </v-alert>

          <div v-else-if="selectedUser">
            <!-- PROFILE HEADER -->
            <div class="profile-header">
              <div class="profile-avatar">
                {{ getInitials(selectedUser.name) }}
              </div>

              <div>
                <div class="profile-name">
                  {{ selectedUser.name }}
                </div>

                <div class="dialog-meta">
                  User ID #{{ selectedUser.id }}
                </div>

                <span
                  class="dialog-pill mt-2"
                  :class="isStudent(selectedUser) ? 'dialog-pill-student' : 'dialog-pill-gov'"
                >
                  {{ selectedUser.user_category }}
                </span>
              </div>
            </div>

            <!-- PERFORMANCE -->
            <v-row dense class="my-5">
              <v-col
                v-for="tile in performanceTiles"
                :key="tile.label"
                cols="6"
                md="3"
              >
                <div class="performance-tile">
                  <v-icon size="20" class="performance-icon">
                    {{ tile.icon }}
                  </v-icon>

                  <div class="performance-value">
                    {{ tile.value }}
                  </div>

                  <div class="dialog-meta">
                    {{ tile.label }}
                  </div>
                </div>
              </v-col>
            </v-row>

            <!-- PERSONAL INFORMATION -->
            <div class="section-title">
              Personal information
            </div>

            <v-row dense class="mb-5">
              <v-col
                v-for="field in personalFields"
                :key="field.label"
                cols="12"
                sm="6"
              >
                <div class="info-field">
                  <div class="info-label">
                    {{ field.label }}
                  </div>

                  <div class="info-value">
                    {{ field.value }}
                  </div>
                </div>
              </v-col>
            </v-row>

            <!-- EDUCATION -->
            <div class="section-title">
              Education information
            </div>

            <v-row dense class="mb-5">
              <v-col
                v-for="field in educationFields"
                :key="field.label"
                cols="12"
                sm="6"
              >
                <div class="info-field">
                  <div class="info-label">
                    {{ field.label }}
                  </div>

                  <div class="info-value">
                    {{ field.value }}
                  </div>
                </div>
              </v-col>
            </v-row>

            <!-- QUIZ PERFORMANCE -->
            <div class="section-title">
              Quiz performance
            </div>

            <v-row dense class="mb-5">
              <v-col
                v-for="field in quizFields"
                :key="field.label"
                cols="6"
                md="4"
              >
                <div class="info-field">
                  <div class="info-label">
                    {{ field.label }}
                  </div>

                  <div class="info-value">
                    {{ field.value }}
                  </div>
                </div>
              </v-col>
            </v-row>

            <!-- SUBSCRIPTION -->
            <div class="section-title">
              Subscription information
            </div>

            <div
              v-if="!selectedUser.subscription"
              class="empty-subscription"
            >
              <v-icon size="24" class="dialog-empty-icon">
                mdi-credit-card-off-outline
              </v-icon>

              <div>
                No subscription found for this user.
              </div>
            </div>

            <v-row v-else dense>
              <v-col cols="12" sm="6">
                <div class="info-field">
                  <div class="info-label">
                    Subscription status
                  </div>

                  <div class="info-value">
                    <span
                      class="dialog-pill"
                      :class="subscriptionTone(selectedUser.subscription.status)"
                    >
                      {{ selectedUser.subscription.status || 'Unknown' }}
                    </span>
                  </div>
                </div>
              </v-col>

              <v-col cols="12" sm="6">
                <div class="info-field">
                  <div class="info-label">
                    Expiry date
                  </div>

                  <div class="info-value">
                    {{ formatDate(selectedUser.subscription.expires_at) }}
                  </div>
                </div>
              </v-col>
            </v-row>
          </div>
        </v-card-text>

        <div class="dialog-divider" />

        <v-card-actions class="pa-4 dialog-footer">
          <v-spacer />

          <v-btn
            depressed
            class="dialog-close-action"
            @click="closeDetails"
          >
            Close
          </v-btn>
        </v-card-actions>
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
/* ========================================
   THEME TOKENS
======================================== */

.users-page {
  --ru-surface: #FFFFFF;
  --ru-surface-solid: #FFFFFF;
  --ru-border: rgba(15, 23, 42, 0.12);
  --ru-text: #0F172A;
  --ru-muted: #475569;
  --ru-faint: #64748B;
  --ru-accent: #0E7490;
  --ru-accent-soft: rgba(14, 116, 144, 0.1);
  --ru-hover: rgba(15, 23, 42, 0.04);
  --ru-field: #FFFFFF;
  --ru-th: #F1F5F9;

  --ru-blue: #1D4ED8;   --ru-blue-bg: rgba(37, 99, 235, 0.1);
  --ru-violet: #6D28D9; --ru-violet-bg: rgba(124, 58, 237, 0.1);
  --ru-cyan: #0E7490;   --ru-cyan-bg: rgba(8, 145, 178, 0.1);
  --ru-green: #047857;  --ru-green-bg: rgba(5, 150, 105, 0.1);
  --ru-amber: #B45309;  --ru-amber-bg: rgba(217, 119, 6, 0.12);
  --ru-pink: #BE185D;   --ru-pink-bg: rgba(219, 39, 119, 0.1);
  --ru-red: #B91C1C;    --ru-red-bg: rgba(220, 38, 38, 0.1);
}

.theme--dark .users-page {
  --ru-surface: rgba(17, 25, 45, 0.72);
  --ru-surface-solid: #0F1729;
  --ru-border: rgba(148, 163, 184, 0.16);
  --ru-text: #F1F5F9;
  --ru-muted: #94A3B8;
  --ru-faint: #64748B;
  --ru-accent: #22D3EE;
  --ru-accent-soft: rgba(34, 211, 238, 0.12);
  --ru-hover: rgba(255, 255, 255, 0.04);
  --ru-field: rgba(255, 255, 255, 0.03);
  --ru-th: rgba(148, 163, 184, 0.06);

  --ru-blue: #60A5FA;   --ru-blue-bg: rgba(59, 130, 246, 0.14);
  --ru-violet: #A78BFA; --ru-violet-bg: rgba(139, 92, 246, 0.16);
  --ru-cyan: #22D3EE;   --ru-cyan-bg: rgba(34, 211, 238, 0.12);
  --ru-green: #34D399;  --ru-green-bg: rgba(52, 211, 153, 0.14);
  --ru-amber: #FBBF24;  --ru-amber-bg: rgba(245, 158, 11, 0.16);
  --ru-pink: #F472B6;   --ru-pink-bg: rgba(236, 72, 153, 0.14);
  --ru-red: #F87171;    --ru-red-bg: rgba(248, 113, 113, 0.14);
}

/* ========================================
   HEADER
======================================== */

.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
}

.page-eyebrow {
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 1.6px;
  color: var(--ru-accent);
  margin-bottom: 6px;
}

.page-title {
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 26px;
  font-weight: 700;
  color: var(--ru-text);
  margin: 0;
}

.page-subtitle {
  color: var(--ru-muted);
  font-size: 14px;
  line-height: 1.5;
  max-width: 640px;
  margin: 6px 0 0;
}

.ghost-btn {
  color: var(--ru-text) !important;
  border-color: var(--ru-border) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  border-radius: 9px;
}

.link-btn {
  color: var(--ru-accent) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}

.v-btn:focus-visible {
  outline: 2px solid var(--ru-accent);
  outline-offset: 2px;
}

/* ========================================
   STATISTICS - 6 IN ONE LINE
======================================== */

.stats-grid {
  display: grid;
  grid-template-columns: repeat(6, minmax(0, 1fr));
  gap: 10px;
}

.stat-card {
  padding: 13px 14px;
  background: var(--ru-surface);
  border: 1px solid var(--ru-border);
  border-radius: 12px;
  transition: border-color 0.15s ease, transform 0.15s ease;
  min-width: 0;
}

.stat-clickable {
  cursor: pointer;
}

.stat-clickable:hover,
.stat-clickable:focus-visible {
  border-color: var(--ru-accent);
  transform: translateY(-2px);
  outline: none;
}

.stat-active {
  border-color: var(--ru-accent);
  background: var(--ru-accent-soft);
}

.stat-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.stat-arrow {
  color: var(--ru-faint) !important;
}

.stat-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 36px;
  height: 36px;
  border-radius: 10px;
  background: var(--t-bg);
  color: var(--t-fg);
}

.stat-icon .v-icon {
  color: inherit !important;
}

.tone-blue   { --t-bg: var(--ru-blue-bg);   --t-fg: var(--ru-blue); }
.tone-violet { --t-bg: var(--ru-violet-bg); --t-fg: var(--ru-violet); }
.tone-cyan   { --t-bg: var(--ru-cyan-bg);   --t-fg: var(--ru-cyan); }
.tone-green  { --t-bg: var(--ru-green-bg);  --t-fg: var(--ru-green); }
.tone-amber  { --t-bg: var(--ru-amber-bg);  --t-fg: var(--ru-amber); }
.tone-pink   { --t-bg: var(--ru-pink-bg);   --t-fg: var(--ru-pink); }

.stat-value {
  margin-top: 11px;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.15;
  color: var(--ru-text);
  font-variant-numeric: tabular-nums;
}

.stat-label {
  margin-top: 4px;
  font-size: 11.5px;
  font-weight: 500;
  color: var(--ru-muted);
  line-height: 1.3;
  overflow-wrap: anywhere;
}

/* ========================================
   PANEL
======================================== */

.panel-card {
  background: var(--ru-surface) !important;
  border: 1px solid var(--ru-border);
  border-radius: 14px !important;
  overflow: hidden;
}

.card-head {
  padding: 18px 20px 10px;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.card-title {
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 16px;
  font-weight: 600;
  color: var(--ru-text);
}

.card-subtitle {
  font-size: 13px;
  color: var(--ru-muted);
  margin-top: 3px;
}

.divider {
  border-color: var(--ru-border) !important;
}

.users-tabs {
  background: transparent !important;
}

.users-tabs ::v-deep .v-tabs-bar {
  background: transparent !important;
}

.users-tabs ::v-deep .v-tab {
  text-transform: none;
  letter-spacing: 0;
  font-size: 14px;
  font-weight: 600;
  color: var(--ru-muted) !important;
}

.users-tabs ::v-deep .v-tab--active {
  color: var(--ru-accent) !important;
}

.users-tabs ::v-deep .v-tabs-slider {
  background-color: var(--ru-accent) !important;
}

/* ========================================
   FIELDS
======================================== */

.field ::v-deep .v-input__control .v-input__slot {
  background: var(--ru-field) !important;
  border-radius: 8px;
}

.field ::v-deep fieldset {
  border-color: var(--ru-border) !important;
}

.field ::v-deep input,
.field ::v-deep .v-select__selection {
  color: var(--ru-text) !important;
}

.field ::v-deep .v-label,
.field ::v-deep .v-icon {
  color: var(--ru-faint) !important;
}

.field.v-input--is-focused ::v-deep fieldset {
  border-color: var(--ru-accent) !important;
}

.reset-btn.v-btn--disabled {
  opacity: 0.45;
}

/* ========================================
   TABLE
======================================== */

.users-table {
  background: transparent !important;
}

.users-table ::v-deep table {
  background: transparent;
}

.users-table ::v-deep thead th {
  background: var(--ru-th) !important;
  color: var(--ru-muted) !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  white-space: nowrap;
  border-bottom: 1px solid var(--ru-border) !important;
}

.users-table ::v-deep thead th .v-icon {
  color: var(--ru-muted) !important;
}

.users-table ::v-deep tbody td {
  height: 68px;
  color: var(--ru-text) !important;
  border-bottom: 1px solid var(--ru-border) !important;
}

.users-table ::v-deep tbody tr {
  cursor: pointer;
  transition: background 0.15s ease;
}

.users-table ::v-deep tbody tr:hover {
  background: var(--ru-hover) !important;
}

.users-table ::v-deep .v-data-footer {
  color: var(--ru-muted) !important;
  border-top: 1px solid var(--ru-border) !important;
}

.users-table ::v-deep .v-data-footer .v-icon,
.users-table ::v-deep .v-data-footer .v-select__selection {
  color: var(--ru-muted) !important;
}

.user-cell {
  display: flex;
  align-items: center;
  gap: 12px;
  min-width: 200px;
  padding: 10px 0;
}

.user-avatar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ru-accent-soft);
  color: var(--ru-accent);
  font-weight: 700;
  width: 38px;
  height: 38px;
  border-radius: 50%;
  font-size: 13px;
}

.user-name {
  font-size: 14px;
  font-weight: 600;
  color: var(--ru-text);
}

.user-meta {
  font-size: 12px;
  color: var(--ru-muted);
  margin-top: 2px;
  overflow-wrap: anywhere;
}

.cell-main {
  font-size: 13.5px;
  font-weight: 500;
  color: var(--ru-text);
}

.category-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  background: var(--t-bg);
  color: var(--t-fg);
}

.pill-student { --t-bg: var(--ru-violet-bg); --t-fg: var(--ru-violet); }
.pill-gov     { --t-bg: var(--ru-cyan-bg);   --t-fg: var(--ru-cyan); }

.medium-pill {
  font-size: 13px;
  font-weight: 500;
  color: var(--ru-text);
}

.medium-pill.is-empty {
  color: var(--ru-faint);
}

.quiz-count {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 30px;
  height: 26px;
  padding: 0 10px;
  border-radius: 999px;
  background: var(--ru-accent-soft);
  color: var(--ru-accent);
  font-size: 13px;
  font-weight: 700;
}

.view-btn {
  color: var(--ru-accent) !important;
}

.view-btn:hover {
  background: var(--ru-accent-soft);
}

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 16px;
  text-align: center;
}

.empty-icon {
  color: var(--ru-faint) !important;
}

.empty-title {
  color: var(--ru-text);
  font-weight: 600;
  font-size: 16px;
  margin-top: 10px;
}

.empty-text {
  color: var(--ru-muted);
  font-size: 13.5px;
  margin-top: 4px;
}

/* ========================================
   DETAILS DIALOG - THEME AWARE (LIGHT + DARK)
   Dialog is teleported to v-app root, so we
   cannot depend on .users-page variables.
======================================== */

::v-deep .details-dialog-content {
  border-radius: 16px !important;
  box-shadow: 0 24px 60px rgba(0, 0, 0, 0.35) !important;
  overflow: hidden !important;
}

::v-deep .details-dialog-content .details-card {
  background: #FFFFFF !important;
  color: #0F172A !important;
  border: 1px solid rgba(15, 23, 42, 0.12) !important;
  border-radius: 16px !important;
  overflow: hidden !important;
}

.theme--dark ::v-deep .details-dialog-content .details-card,
body.theme--dark ::v-deep .details-dialog-content .details-card,
.v-application.theme--dark ::v-deep .details-dialog-content .details-card {
  background: #0F1729 !important;
  color: #F1F5F9 !important;
  border: 1px solid rgba(148, 163, 184, 0.22) !important;
}

/* Header */
::v-deep .details-dialog-content .dialog-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 24px;
  background: #FFFFFF !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-head,
body.theme--dark ::v-deep .details-dialog-content .dialog-head,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-head {
  background: #0F1729 !important;
}

::v-deep .details-dialog-content .dialog-title {
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 16px;
  font-weight: 600;
  color: #0F172A !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-title,
body.theme--dark ::v-deep .details-dialog-content .dialog-title,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-title {
  color: #F1F5F9 !important;
}

::v-deep .details-dialog-content .dialog-subtitle {
  font-size: 13px;
  color: #475569 !important;
  margin-top: 3px;
}

.theme--dark ::v-deep .details-dialog-content .dialog-subtitle,
body.theme--dark ::v-deep .details-dialog-content .dialog-subtitle,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-subtitle {
  color: #94A3B8 !important;
}

::v-deep .details-dialog-content .dialog-close-btn {
  color: #475569 !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-close-btn,
body.theme--dark ::v-deep .details-dialog-content .dialog-close-btn,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-close-btn {
  color: #94A3B8 !important;
}

::v-deep .details-dialog-content .dialog-divider {
  height: 1px;
  background: rgba(15, 23, 42, 0.12) !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-divider,
body.theme--dark ::v-deep .details-dialog-content .dialog-divider,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-divider {
  background: rgba(148, 163, 184, 0.18) !important;
}

/* Body */
::v-deep .details-dialog-content .details-body {
  background: #FFFFFF !important;
  color: #0F172A !important;
}

.theme--dark ::v-deep .details-dialog-content .details-body,
body.theme--dark ::v-deep .details-dialog-content .details-body,
.v-application.theme--dark ::v-deep .details-dialog-content .details-body {
  background: #0F1729 !important;
  color: #F1F5F9 !important;
}

::v-deep .details-dialog-content .dialog-loading {
  padding: 60px 20px;
  text-align: center;
  color: #475569 !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-loading,
body.theme--dark ::v-deep .details-dialog-content .dialog-loading,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-loading {
  color: #94A3B8 !important;
}

/* Profile */
::v-deep .details-dialog-content .profile-header {
  display: flex;
  align-items: center;
  gap: 18px;
}

::v-deep .details-dialog-content .profile-avatar {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  width: 76px;
  height: 76px;
  border-radius: 50%;
  font-size: 26px;
  font-weight: 700;
  background: rgba(14, 116, 144, 0.1) !important;
  color: #0E7490 !important;
}

.theme--dark ::v-deep .details-dialog-content .profile-avatar,
body.theme--dark ::v-deep .details-dialog-content .profile-avatar,
.v-application.theme--dark ::v-deep .details-dialog-content .profile-avatar {
  background: rgba(34, 211, 238, 0.14) !important;
  color: #22D3EE !important;
}

::v-deep .details-dialog-content .profile-name {
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  color: #0F172A !important;
}

.theme--dark ::v-deep .details-dialog-content .profile-name,
body.theme--dark ::v-deep .details-dialog-content .profile-name,
.v-application.theme--dark ::v-deep .details-dialog-content .profile-name {
  color: #F1F5F9 !important;
}

::v-deep .details-dialog-content .dialog-meta {
  font-size: 12px;
  color: #475569 !important;
  margin-top: 2px;
}

.theme--dark ::v-deep .details-dialog-content .dialog-meta,
body.theme--dark ::v-deep .details-dialog-content .dialog-meta,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-meta {
  color: #94A3B8 !important;
}

/* Performance tiles */
::v-deep .details-dialog-content .performance-tile {
  height: 100%;
  padding: 14px 16px;
  border-radius: 12px;
  background: #F8FAFC !important;
  border: 1px solid rgba(15, 23, 42, 0.1) !important;
}

.theme--dark ::v-deep .details-dialog-content .performance-tile,
body.theme--dark ::v-deep .details-dialog-content .performance-tile,
.v-application.theme--dark ::v-deep .details-dialog-content .performance-tile {
  background: #131C33 !important;
  border: 1px solid rgba(148, 163, 184, 0.18) !important;
}

::v-deep .details-dialog-content .performance-icon {
  color: #0E7490 !important;
}

.theme--dark ::v-deep .details-dialog-content .performance-icon,
body.theme--dark ::v-deep .details-dialog-content .performance-icon,
.v-application.theme--dark ::v-deep .details-dialog-content .performance-icon {
  color: #22D3EE !important;
}

::v-deep .details-dialog-content .performance-value {
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  margin-top: 8px;
  color: #0F172A !important;
}

.theme--dark ::v-deep .details-dialog-content .performance-value,
body.theme--dark ::v-deep .details-dialog-content .performance-value,
.v-application.theme--dark ::v-deep .details-dialog-content .performance-value {
  color: #F1F5F9 !important;
}

/* Section titles */
::v-deep .details-dialog-content .section-title {
  font-size: 14px;
  font-weight: 700;
  margin-bottom: 12px;
  color: #0F172A !important;
}

.theme--dark ::v-deep .details-dialog-content .section-title,
body.theme--dark ::v-deep .details-dialog-content .section-title,
.v-application.theme--dark ::v-deep .details-dialog-content .section-title {
  color: #F1F5F9 !important;
}

/* Info fields */
::v-deep .details-dialog-content .info-field {
  height: 100%;
  padding: 12px 14px;
  border-radius: 10px;
  background: #F8FAFC !important;
  border: 1px solid rgba(15, 23, 42, 0.1) !important;
}

.theme--dark ::v-deep .details-dialog-content .info-field,
body.theme--dark ::v-deep .details-dialog-content .info-field,
.v-application.theme--dark ::v-deep .details-dialog-content .info-field {
  background: #131C33 !important;
  border: 1px solid rgba(148, 163, 184, 0.18) !important;
}

::v-deep .details-dialog-content .info-label {
  font-size: 12px;
  color: #475569 !important;
  margin-bottom: 4px;
}

.theme--dark ::v-deep .details-dialog-content .info-label,
body.theme--dark ::v-deep .details-dialog-content .info-label,
.v-application.theme--dark ::v-deep .details-dialog-content .info-label {
  color: #94A3B8 !important;
}

::v-deep .details-dialog-content .info-value {
  font-size: 13.5px;
  font-weight: 600;
  color: #0F172A !important;
  overflow-wrap: anywhere;
}

.theme--dark ::v-deep .details-dialog-content .info-value,
body.theme--dark ::v-deep .details-dialog-content .info-value,
.v-application.theme--dark ::v-deep .details-dialog-content .info-value {
  color: #F1F5F9 !important;
}

/* Empty subscription */
::v-deep .details-dialog-content .empty-subscription {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px;
  border-radius: 10px;
  font-size: 13.5px;
  background: #F8FAFC !important;
  border: 1px dashed rgba(15, 23, 42, 0.15) !important;
  color: #475569 !important;
}

.theme--dark ::v-deep .details-dialog-content .empty-subscription,
body.theme--dark ::v-deep .details-dialog-content .empty-subscription,
.v-application.theme--dark ::v-deep .details-dialog-content .empty-subscription {
  background: #131C33 !important;
  border: 1px dashed rgba(148, 163, 184, 0.22) !important;
  color: #94A3B8 !important;
}

::v-deep .details-dialog-content .dialog-empty-icon {
  color: #64748B !important;
}

/* Dialog pills */
::v-deep .details-dialog-content .dialog-pill {
  display: inline-flex;
  align-items: center;
  padding: 4px 11px;
  border-radius: 999px;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}

::v-deep .details-dialog-content .dialog-pill-student {
  background: rgba(124, 58, 237, 0.1) !important;
  color: #6D28D9 !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-pill-student,
body.theme--dark ::v-deep .details-dialog-content .dialog-pill-student,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-pill-student {
  background: rgba(139, 92, 246, 0.18) !important;
  color: #A78BFA !important;
}

::v-deep .details-dialog-content .dialog-pill-gov {
  background: rgba(8, 145, 178, 0.1) !important;
  color: #0E7490 !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-pill-gov,
body.theme--dark ::v-deep .details-dialog-content .dialog-pill-gov,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-pill-gov {
  background: rgba(34, 211, 238, 0.14) !important;
  color: #22D3EE !important;
}

::v-deep .details-dialog-content .dialog-pill-green {
  background: rgba(5, 150, 105, 0.1) !important;
  color: #047857 !important;
  text-transform: capitalize;
}

.theme--dark ::v-deep .details-dialog-content .dialog-pill-green,
body.theme--dark ::v-deep .details-dialog-content .dialog-pill-green,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-pill-green {
  background: rgba(52, 211, 153, 0.16) !important;
  color: #34D399 !important;
}

::v-deep .details-dialog-content .dialog-pill-red {
  background: rgba(220, 38, 38, 0.1) !important;
  color: #B91C1C !important;
  text-transform: capitalize;
}

.theme--dark ::v-deep .details-dialog-content .dialog-pill-red,
body.theme--dark ::v-deep .details-dialog-content .dialog-pill-red,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-pill-red {
  background: rgba(248, 113, 113, 0.16) !important;
  color: #F87171 !important;
}

::v-deep .details-dialog-content .dialog-pill-neutral {
  background: rgba(15, 23, 42, 0.06) !important;
  color: #475569 !important;
  text-transform: capitalize;
}

.theme--dark ::v-deep .details-dialog-content .dialog-pill-neutral,
body.theme--dark ::v-deep .details-dialog-content .dialog-pill-neutral,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-pill-neutral {
  background: rgba(255, 255, 255, 0.08) !important;
  color: #94A3B8 !important;
}

/* Footer */
::v-deep .details-dialog-content .dialog-footer {
  background: #F8FAFC !important;
}

.theme--dark ::v-deep .details-dialog-content .dialog-footer,
body.theme--dark ::v-deep .details-dialog-content .dialog-footer,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-footer {
  background: #0F1729 !important;
}

::v-deep .details-dialog-content .dialog-close-action {
  background: #0E7490 !important;
  color: #FFFFFF !important;
  font-weight: 700;
  text-transform: none;
  letter-spacing: 0;
  border-radius: 9px;
}

.theme--dark ::v-deep .details-dialog-content .dialog-close-action,
body.theme--dark ::v-deep .details-dialog-content .dialog-close-action,
.v-application.theme--dark ::v-deep .details-dialog-content .dialog-close-action {
  background: #22D3EE !important;
  color: #0B1120 !important;
}

/* ========================================
   RESPONSIVE
======================================== */

@media (max-width: 1280px) {
  .stats-grid {
    grid-template-columns: repeat(3, minmax(0, 1fr));
  }
}

@media (max-width: 768px) {
  .stats-grid {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
}

@media (max-width: 600px) {
  .page-title {
    font-size: 22px;
  }

  ::v-deep .details-dialog-content .profile-name {
    font-size: 18px;
  }

  ::v-deep .details-dialog-content .profile-avatar {
    width: 60px;
    height: 60px;
    font-size: 20px;
  }

  .stat-value {
    font-size: 20px;
  }
}

@media (prefers-reduced-motion: reduce) {
  .stat-card,
  .users-table ::v-deep tbody tr {
    transition: none;
  }

  .stat-clickable:hover {
    transform: none;
  }
}
</style>
