<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Teachers
        </h1>
        <p class="page-subtitle">
          Create teacher accounts and choose which tools each teacher can use in the Teacher Portal.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add teacher
      </v-btn>
    </div>

    <!-- Load error -->
    <v-alert
      v-if="errorMessage"
      type="error"
      dense
      text
      dismissible
      class="mb-4"
    >
      <div class="d-flex align-center flex-wrap">
        <span>{{ errorMessage }}</span>
        <v-spacer />
        <v-btn small text color="error" @click="retryLoad">
          Try again
        </v-btn>
      </div>
    </v-alert>

    <!-- ============ SUMMARY ============ -->
    <v-row dense class="mb-4">
      <v-col v-for="stat in stats" :key="stat.label" cols="12" sm="4">
        <div class="stat-card">
          <span class="stat-icon" :class="stat.cls">
            <v-icon size="20">{{ stat.icon }}</v-icon>
          </span>
          <div>
            <div class="stat-value">
              {{ stat.value }}
            </div>
            <div class="stat-label">
              {{ stat.label }}
            </div>
          </div>
        </div>
      </v-col>
    </v-row>

    <v-card class="panel-card" flat>
      <!-- ============ TOOLBAR ============ -->
      <div class="toolbar">
        <div class="toolbar-title">
          All teachers
        </div>

        <v-text-field
          v-model="search"
          placeholder="Search by name, email or permission"
          prepend-inner-icon="mdi-magnify"
          outlined
          dense
          hide-details
          clearable
          class="dark-field search-field"
        />
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="teachers"
        :search="search"
        :custom-filter="customFilter"
        :loading="loading"
        :items-per-page="10"
        :footer-props="{ itemsPerPageOptions: [10, 25, 50], itemsPerPageText: 'Teachers per page' }"
        loading-text="Loading teachers…"
        class="dark-table"
      >
        <template v-slot:item.name="{ item }">
          <div class="teacher-cell">
            <span class="avatar">{{ initialsOf(item.name) }}</span>
            <div class="teacher-text">
              <div class="cell-name">
                {{ item.name }}
              </div>
              <div class="cell-sub">
                {{ item.email }}
              </div>
            </div>
          </div>
        </template>

        <template v-slot:item.permissions="{ item }">
          <div v-if="item.permissions && item.permissions.length" class="perm-cell">
            <span
              v-for="permission in item.permissions.slice(0, 3)"
              :key="permission.id || permission.name"
              class="perm-chip"
            >
              {{ formatPermission(permission.name) }}
            </span>

            <v-tooltip v-if="item.permissions.length > 3" top max-width="320">
              <template v-slot:activator="{ on, attrs }">
                <span class="perm-chip perm-chip--more" v-bind="attrs" v-on="on">
                  +{{ item.permissions.length - 3 }} more
                </span>
              </template>
              <span>
                {{ item.permissions.slice(3).map(p => formatPermission(p.name)).join(', ') }}
              </span>
            </v-tooltip>
          </div>
          <span v-else class="no-access">
            <v-icon size="15">mdi-lock-outline</v-icon>
            No permissions
          </span>
        </template>

        <template v-slot:item.actions="{ item }">
          <v-tooltip left>
            <template v-slot:activator="{ on, attrs }">
              <v-btn
                icon
                small
                class="icon-btn edit"
                aria-label="Edit teacher"
                v-bind="attrs"
                v-on="on"
                @click="editTeacher(item)"
              >
                <v-icon size="18">
                  mdi-pencil-outline
                </v-icon>
              </v-btn>
            </template>
            <span>Edit teacher</span>
          </v-tooltip>
        </template>

        <template v-slot:no-data>
          <div class="empty-state">
            <v-icon size="44" color="#475569">
              mdi-account-school-outline
            </v-icon>
            <div class="empty-title">
              No teachers yet
            </div>
            <div class="empty-text">
              Add a teacher so they can sign in to the Teacher Portal.
            </div>
            <v-btn class="create-btn mt-4" @click="openCreateDialog">
              <v-icon left size="18">
                mdi-plus
              </v-icon>
              Add teacher
            </v-btn>
          </div>
        </template>

        <template v-slot:no-results>
          <div class="empty-state">
            <v-icon size="40" color="#475569">
              mdi-magnify-close
            </v-icon>
            <div class="empty-title">
              No matching teachers
            </div>
            <div class="empty-text">
              Try a different search term.
            </div>
            <v-btn small text class="cancel-btn mt-2" @click="search = ''">
              Clear search
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog v-model="dialog" max-width="700" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ editing ? 'Edit teacher' : 'Add teacher' }}
            <div class="dialog-sub">
              {{ editing ? 'Update the account details and what this teacher can access.' : 'Create the account, then choose which tools this teacher can use.' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <!-- Account -->
          <section class="form-section">
            <h3 class="section-title">
              Account
            </h3>

            <v-text-field
              v-model="form.name"
              label="Full name"
              outlined
              dense
              autofocus
              :error-messages="fieldErrors.name"
              class="dark-field mt-3"
            />

            <v-text-field
              v-model="form.email"
              label="Email address"
              type="email"
              outlined
              dense
              :error-messages="fieldErrors.email"
              class="dark-field"
            />

            <v-text-field
              v-model="form.password"
              :label="editing ? 'New password (optional)' : 'Password'"
              :type="showPassword ? 'text' : 'password'"
              :append-icon="showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline'"
              outlined
              dense
              autocomplete="new-password"
              :hint="editing ? 'Leave empty to keep the current password.' : ''"
              :persistent-hint="editing"
              :error-messages="fieldErrors.password"
              class="dark-field"
              @click:append="showPassword = !showPassword"
            />
          </section>

          <!-- Permissions -->
          <section class="form-section">
            <div class="d-flex align-center flex-wrap">
              <div>
                <h3 class="section-title">
                  Permissions
                </h3>
                <p class="section-hint mb-0">
                  {{ form.permissions.length }} of {{ availablePermissions.length }} selected.
                  Teachers only see the tools you tick.
                </p>
              </div>
              <v-spacer />
              <v-btn
                v-if="availablePermissions.length"
                small
                text
                class="link-btn"
                :disabled="permissionsLoading || detailLoading"
                @click="toggleAllPermissions"
              >
                {{ allSelected ? 'Clear all' : 'Select all' }}
              </v-btn>
            </div>

            <div v-if="permissionsLoading || detailLoading" class="text-center pa-6">
              <v-progress-circular indeterminate color="#22D3EE" size="30" />
              <div class="muted mt-2">
                {{ detailLoading ? 'Loading the latest details…' : 'Loading permissions…' }}
              </div>
            </div>

            <v-alert
              v-else-if="!availablePermissions.length"
              type="warning"
              text
              dense
              class="mt-3"
            >
              No permissions available.
            </v-alert>

            <div v-else class="perm-grid mt-3">
              <label
                v-for="permission in availablePermissions"
                :key="permission.id"
                class="perm-card"
                :class="{ selected: form.permissions.includes(permission.name) }"
              >
                <v-checkbox
                  v-model="form.permissions"
                  :value="permission.name"
                  hide-details
                  dense
                  class="mt-0 pt-0 perm-check"
                  :aria-label="formatPermission(permission.name)"
                />
                <span class="perm-label">{{ formatPermission(permission.name) }}</span>
              </label>
            </div>
          </section>

          <v-alert
            v-if="dialogError"
            type="error"
            dense
            text
            class="mt-2 mb-2"
          >
            {{ dialogError }}
          </v-alert>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="saving" @click="closeDialog">
            Cancel
          </v-btn>
          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving || permissionsLoading || detailLoading"
            @click="saveTeacher"
          >
            {{ editing ? 'Save changes' : 'Create teacher' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Success -->
    <v-snackbar v-model="snackbar" color="success" timeout="3500" top right>
      {{ successMessage }}
      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar = false">
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
export default {
  layout: 'default',
  middleware: 'auth',

  data () {
    return {
      loading: false,
      saving: false,
      permissionsLoading: false,
      detailLoading: false,

      dialog: false,
      editing: false,
      showPassword: false,
      snackbar: false,

      search: '',
      teachers: [],
      availablePermissions: [],

      errorMessage: '',
      successMessage: '',
      dialogError: '',
      fieldErrors: {},

      headers: [
        { text: 'Teacher', value: 'name' },
        { text: 'Permissions', value: 'permissions', sortable: false },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end', width: '100px' }
      ],

      form: {
        id: null,
        name: '',
        email: '',
        password: '',
        permissions: []
      }
    }
  },

  computed: {
    totalTeachers () {
      return this.teachers.length
    },

    teachersWithPermissions () {
      return this.teachers.filter(
        teacher => teacher.permissions && teacher.permissions.length
      ).length
    },

    teachersWithoutPermissions () {
      return this.teachers.filter(
        teacher => !teacher.permissions || !teacher.permissions.length
      ).length
    },

    stats () {
      return [
        { label: 'Total teachers', value: this.totalTeachers, icon: 'mdi-account-school-outline', cls: 'blue' },
        { label: 'With permissions', value: this.teachersWithPermissions, icon: 'mdi-key-outline', cls: 'green' },
        { label: 'No permissions', value: this.teachersWithoutPermissions, icon: 'mdi-lock-outline', cls: 'amber' }
      ]
    },

    allSelected () {
      return (
        this.availablePermissions.length > 0 &&
        this.form.permissions.length === this.availablePermissions.length
      )
    }
  },

  mounted () {
    this.loadTeachers()
    this.loadPermissions()
  },

  methods: {
    notifySuccess (message) {
      this.successMessage = message
      this.snackbar = true
    },

    retryLoad () {
      this.loadTeachers()

      if (!this.availablePermissions.length) {
        this.loadPermissions()
      }
    },

    customFilter (value, search, item) {
      const q = String(search || '').toLowerCase().trim()

      if (!q) {
        return true
      }

      return [
        item.name,
        item.email,
        ...(item.permissions || []).map(p => this.formatPermission(p.name))
      ].some(v => String(v || '').toLowerCase().includes(q))
    },

    initialsOf (name) {
      return (name || '?')
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('') || '?'
    },

    toggleAllPermissions () {
      this.form.permissions = this.allSelected
        ? []
        : this.availablePermissions.map(permission => permission.name)
    },

    async loadTeachers () {
      this.loading = true
      this.errorMessage = ''

      try {
        const response = await this.$axios.get('/admin/teachers', {
          params: { per_page: 100 }
        })

        const result = response.data
        const data = result.data || []

        // Laravel paginated response: data.data contains teacher records.
        this.teachers = Array.isArray(data)
          ? data
          : (Array.isArray(data.data) ? data.data : [])

        this.teachers = this.teachers.map((teacher) => {
          return {
            ...teacher,
            permissions: teacher.permissions || []
          }
        })
      } catch (error) {
        this.errorMessage = this.getErrorMessage(
          error,
          'Failed to load teachers.'
        )
      } finally {
        this.loading = false
      }
    },

    async loadPermissions () {
      this.permissionsLoading = true

      try {
        const response = await this.$axios.get(
          '/admin/teachers/permissions'
        )

        const result = response.data
        this.availablePermissions = Array.isArray(result.data)
          ? result.data
          : []
      } catch (error) {
        this.errorMessage = this.getErrorMessage(
          error,
          'Failed to load available permissions.'
        )
      } finally {
        this.permissionsLoading = false
      }
    },

    openCreateDialog () {
      this.editing = false
      this.dialogError = ''
      this.fieldErrors = {}
      this.showPassword = false

      this.form = {
        id: null,
        name: '',
        email: '',
        password: '',
        permissions: []
      }

      this.dialog = true
    },

    async editTeacher (teacher) {
      this.editing = true
      this.dialogError = ''
      this.fieldErrors = {}
      this.showPassword = false

      this.form = {
        id: teacher.id,
        name: teacher.name || '',
        email: teacher.email || '',
        password: '',
        permissions: (teacher.permissions || []).map(
          permission => permission.name
        )
      }

      this.dialog = true

      // Load the latest teacher details from backend.
      this.detailLoading = true

      try {
        const response = await this.$axios.get(
          `/admin/teachers/${teacher.id}`
        )

        const data = response.data.data || {}

        this.form.name = data.name || this.form.name
        this.form.email = data.email || this.form.email

        if (Array.isArray(data.permissions)) {
          this.form.permissions = data.permissions.map(
            permission => typeof permission === 'string'
              ? permission
              : permission.name
          )
        }
      } catch (error) {
        this.dialogError = this.getErrorMessage(
          error,
          'Could not load the latest teacher details.'
        )
      } finally {
        this.detailLoading = false
      }
    },

    async saveTeacher () {
      this.dialogError = ''
      this.fieldErrors = {}

      if (!this.form.name || !this.form.email) {
        this.dialogError = 'Please enter teacher name and email.'
        return
      }

      if (!this.editing && !this.form.password) {
        this.dialogError = 'Please enter a password.'
        return
      }

      this.saving = true

      try {
        const payload = {
          name: this.form.name,
          email: this.form.email,
          permissions: this.form.permissions
        }

        if (this.form.password) {
          payload.password = this.form.password
        }

        if (this.editing) {
          // Update teacher details.
          await this.$axios.put(
            `/admin/teachers/${this.form.id}`,
            payload
          )

          // Update teacher permissions separately.
          await this.$axios.put(
            `/admin/teachers/${this.form.id}/permissions`,
            {
              permissions: this.form.permissions
            }
          )

          this.notifySuccess('Teacher updated successfully.')
        } else {
          // Create teacher with selected permissions.
          await this.$axios.post('/admin/teachers', payload)

          this.notifySuccess('Teacher created successfully.')
        }

        this.dialog = false
        await this.loadTeachers()
      } catch (error) {
        const responseData = error.response &&
          error.response.data

        if (responseData && responseData.errors) {
          this.fieldErrors = responseData.errors
          this.dialogError = responseData.message ||
            'Please check the entered details.'
        } else {
          this.dialogError = this.getErrorMessage(
            error,
            'Unable to save teacher.'
          )
        }
      } finally {
        this.saving = false
      }
    },

    closeDialog () {
      if (this.saving) { return }
      this.dialog = false
      this.dialogError = ''
      this.fieldErrors = {}
    },

    formatPermission (name) {
      return (name || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, letter => letter.toUpperCase())
    },

    getErrorMessage (error, fallback) {
      if (
        error.response &&
        error.response.data &&
        error.response.data.message
      ) {
        return error.response.data.message
      }

      return fallback
    }
  }
}
</script>

<style scoped>
/* ---------- Header ---------- */
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.page-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle { color: #94A3B8; font-size: 14px; line-height: 1.5; max-width: 600px; margin: 6px 0 0; }
.muted { color: #64748B; font-size: 13px; }

/* ---------- Buttons ---------- */
.create-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.save-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.cancel-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }
.link-btn { color: #22D3EE !important; text-transform: none; letter-spacing: 0; font-weight: 600; }
.icon-btn.edit { color: #FBBF24 !important; }
.icon-btn:hover { background: rgba(255, 255, 255, 0.06); }
.v-btn:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

/* ---------- Stats ---------- */
.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: rgba(17, 25, 45, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 12px;
}
.stat-icon { display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 10px; }
.stat-icon .v-icon { color: inherit !important; }
.stat-icon.blue  { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.stat-icon.green { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.stat-icon.amber { background: rgba(245, 158, 11, 0.14); color: #FBBF24; }
.stat-value { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-size: 22px; font-weight: 700; line-height: 1.1; }
.stat-label { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }

/* ---------- Panel / toolbar ---------- */
.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
  overflow: hidden;
}
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}
.toolbar-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 15px; }
.search-field { max-width: 360px; min-width: 240px; flex: 1 1 280px; }

/* ---------- Fields ---------- */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: rgba(255, 255, 255, 0.03) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: rgba(148, 163, 184, 0.25) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea { color: #F1F5F9 !important; }
.dark-field ::v-deep .v-label { color: #94A3B8 !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: #22D3EE !important; }
.dark-field ::v-deep .v-icon { color: #64748B !important; }
.dark-field ::v-deep .v-messages { color: #94A3B8; }

/* ---------- Table ---------- */
.dark-table { background: transparent !important; }
.dark-table ::v-deep table { background: transparent; }
.dark-table ::v-deep th {
  background: rgba(148, 163, 184, 0.05) !important;
  color: #94A3B8 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  height: 46px !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
}
.dark-table ::v-deep th .v-icon { color: #94A3B8 !important; }
.dark-table ::v-deep td {
  color: #E2E8F0 !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08) !important;
  font-size: 14px;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}
.dark-table ::v-deep tbody tr:hover { background: rgba(255, 255, 255, 0.03) !important; }
.dark-table ::v-deep .v-data-footer { color: #94A3B8 !important; border-top: 1px solid rgba(148, 163, 184, 0.12) !important; }
.dark-table ::v-deep .v-data-footer .v-icon,
.dark-table ::v-deep .v-select__selection { color: #94A3B8 !important; }

.teacher-cell { display: flex; align-items: center; gap: 14px; min-width: 240px; }
.avatar {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 50%;
  background: linear-gradient(135deg, #22D3EE, #6366F1);
  color: #0B1120;
  font-size: 14px;
  font-weight: 700;
}
.teacher-text { min-width: 0; }
.cell-name { color: #F1F5F9; font-weight: 600; font-size: 14.5px; line-height: 1.3; }
.cell-sub { color: #94A3B8; font-size: 12.5px; margin-top: 2px; word-break: break-all; }

.perm-cell { display: flex; flex-wrap: wrap; gap: 6px; max-width: 520px; }
.perm-chip {
  display: inline-block;
  padding: 3px 10px;
  border-radius: 999px;
  background: rgba(34, 211, 238, 0.12);
  color: #22D3EE;
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
}
.perm-chip--more { background: rgba(148, 163, 184, 0.14); color: #CBD5E1; cursor: default; }
.no-access { display: inline-flex; align-items: center; gap: 6px; color: #64748B; font-size: 13px; }
.no-access .v-icon { color: inherit !important; }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: 44px 16px; text-align: center; }
.empty-title { color: #E2E8F0; font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: #64748B; font-size: 13.5px; margin-top: 4px; }

/* ---------- Dialog ---------- */
.dialog-card { background: #0F1729 !important; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 14px; }
.dialog-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  padding: 20px 24px 8px !important;
}
.dialog-sub { color: #94A3B8; font-family: 'Roboto', sans-serif; font-weight: 400; font-size: 13.5px; margin-top: 4px; }
.dialog-body { padding: 8px 24px !important; max-height: 68vh; }
.dialog-actions { border-top: 1px solid rgba(148, 163, 184, 0.1); padding: 12px 24px !important; }

.form-section { padding: 14px 0 6px; border-bottom: 1px solid rgba(148, 163, 184, 0.1); margin-bottom: 8px; }
.form-section:last-of-type { border-bottom: 0; }
.section-title { color: #F1F5F9; font-size: 15px; font-weight: 600; margin: 0; }
.section-hint { color: #94A3B8; font-size: 13px; margin: 2px 0 0; }

.perm-grid { display: grid; grid-template-columns: repeat(2, 1fr); gap: 10px; }
@media (max-width: 600px) { .perm-grid { grid-template-columns: 1fr; } }
.perm-card {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 10px 12px;
  border: 1px solid rgba(148, 163, 184, 0.2);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.perm-card:hover { border-color: rgba(34, 211, 238, 0.5); }
.perm-card.selected { border-color: rgba(34, 211, 238, 0.6); background: rgba(34, 211, 238, 0.07); }
.perm-check { flex: 0 0 auto; margin-right: -4px !important; }
.perm-label { color: #E2E8F0; font-size: 13.5px; font-weight: 500; line-height: 1.3; }
.perm-card ::v-deep .v-icon { color: #64748B; }
.perm-card.selected ::v-deep .v-icon { color: #22D3EE; }
</style>
