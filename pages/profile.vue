<template>
  <div>
    <div class="d-flex align-center justify-space-between mb-8 flex-wrap">
      <div>
        <h1 class="page-title">
          My Profile
        </h1>

        <p class="page-subtitle">
          Manage your administrator profile.
        </p>
      </div>

      <v-btn
        class="save-btn"
        depressed
        :loading="saving"
        @click="updateProfile"
      >
        <v-icon left size="18">
          mdi-content-save-outline
        </v-icon>

        Save Changes
      </v-btn>
    </div>

    <v-alert
      v-if="error"
      type="error"
      dense
      text
      class="mb-5"
    >
      {{ error }}
    </v-alert>

    <v-row>
      <!-- LEFT -->

      <v-col
        cols="12"
        md="4"
      >
        <v-card
          class="panel-card"
          flat
        >
          <v-card-text class="text-center pa-8">
            <v-avatar
              size="110"
              color="var(--ql-accent)"
            >
              <span class="avatar-text">
                {{ initials }}
              </span>
            </v-avatar>

            <div class="profile-name mt-5">
              {{ form.name }}
            </div>

            <div class="profile-email">
              {{ form.email }}
            </div>

            <v-chip
              small
              class="admin-chip mt-4"
            >
              Administrator
            </v-chip>
          </v-card-text>
        </v-card>
      </v-col>

      <!-- RIGHT -->

      <v-col
        cols="12"
        md="8"
      >
        <v-card
          class="panel-card"
          flat
        >
          <v-card-title class="panel-title">
            <v-icon
              left
              color="var(--ql-accent)"
            >
              mdi-account-outline
            </v-icon>

            Personal Information
          </v-card-title>

          <v-card-text>
            <v-row>
              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.name"
                  outlined
                  dense
                  class="dark-field"
                  label="Full Name"
                  prepend-inner-icon="mdi-account-outline"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="form.email"
                  outlined
                  dense
                  type="email"
                  class="dark-field"
                  label="Email Address"
                  prepend-inner-icon="mdi-email-outline"
                />
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>

        <!-- Change Password Card -->
        <v-card
          class="panel-card mt-6"
          flat
        >
          <v-card-title class="panel-title">
            <v-icon
              left
              color="var(--ql-accent)"
            >
              mdi-lock-reset
            </v-icon>

            Change Password
          </v-card-title>

          <v-card-text>
            <v-row>
              <v-col cols="12">
                <v-text-field
                  v-model="passwordForm.current_password"
                  outlined
                  dense
                  class="dark-field"
                  type="password"
                  label="Current Password"
                  prepend-inner-icon="mdi-lock-outline"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="passwordForm.password"
                  outlined
                  dense
                  class="dark-field"
                  type="password"
                  label="New Password"
                  prepend-inner-icon="mdi-lock-plus-outline"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-text-field
                  v-model="passwordForm.password_confirmation"
                  outlined
                  dense
                  class="dark-field"
                  type="password"
                  label="Confirm Password"
                  prepend-inner-icon="mdi-lock-check-outline"
                />
              </v-col>

              <v-col cols="12">
                <v-btn
                  class="change-password-btn"
                  depressed
                  :loading="changingPassword"
                  @click="changePassword"
                >
                  <v-icon left size="18">
                    mdi-lock-reset
                  </v-icon>

                  Change Password
                </v-btn>
              </v-col>
            </v-row>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <v-snackbar
      v-model="snackbar"
      color="success"
      timeout="2500"
    >
      {{ snackbarText }}
    </v-snackbar>
  </div>
</template>

<script>
export default {

  middleware: 'auth',

  data () {
    return {

      loading: false,

      saving: false,

      changingPassword: false,

      snackbar: false,

      snackbarText: '',

      error: '',

      form: {
        id: null,
        name: '',
        email: ''
      },

      passwordForm: {
        current_password: '',
        password: '',
        password_confirmation: ''
      }

    }
  },

  computed: {

    initials () {
      return this.form.name
        ? this.form.name
          .split(' ')
          .map(x => x[0])
          .join('')
          .substring(0, 2)
          .toUpperCase()
        : 'A'
    }

  },

  mounted () {
    this.loadProfile()
  },

  methods: {

    async loadProfile () {
      this.loading = true
      this.error = ''

      try {
        const response = await this.$axios.get('/admin/profile')

        const user = response.data.user

        this.form = {
          id: user.id,
          name: user.name,
          email: user.email
        }
      } catch (e) {
        this.error =
          e.response?.data?.message ||
          'Unable to load profile.'
      } finally {
        this.loading = false
      }
    },

    async updateProfile () {
      this.saving = true
      this.error = ''

      try {
        const response = await this.$axios.put('/admin/profile', {
          name: this.form.name,
          email: this.form.email
        })

        this.snackbarText = response.data.message
        this.snackbar = true
      } catch (e) {
        this.error =
          e.response?.data?.message ||
          'Unable to save changes.'
      } finally {
        this.saving = false
      }
    },

    async changePassword () {
      this.changingPassword = true

      try {
        const response = await this.$axios.put('/admin/profile/password', this.passwordForm)

        this.snackbarText = response.data.message
        this.snackbar = true

        this.passwordForm = {
          current_password: '',
          password: '',
          password_confirmation: ''
        }
      } catch (e) {
        this.error =
          e.response?.data?.message ||
          'Unable to change password.'
      } finally {
        this.changingPassword = false
      }
    }

  }

}
</script>

<style scoped>

.page-title {
  color: var(--ql-text);
  font-size: 24px;
  font-weight: 700;
  font-family: 'Sora', 'Poppins', sans-serif;
  margin: 0;
}

.page-subtitle {
  color: var(--ql-muted);
  margin-top: 4px;
  font-size: 13.5px;
}

.save-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  text-transform: none;
  box-shadow: none !important;
}

.save-btn:hover {
  opacity: .95;
}

.change-password-btn {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
  font-weight: 600;
  text-transform: none;
  box-shadow: none !important;
}

.change-password-btn:hover {
  background: var(--ql-accent-soft-strong) !important;
}

.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
}

.panel-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 15px;
}

.profile-name {
  font-size: 22px;
  font-weight: 700;
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
}

.profile-email {
  color: var(--ql-muted);
  font-size: 13px;
  margin-top: 6px;
}

.avatar-text {
  font-size: 36px;
  font-weight: 700;
  color: var(--ql-on-accent);
}

.admin-chip {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
  font-weight: 600;
}

/* ==========================================
   TEXT FIELDS
========================================== */

.dark-field ::v-deep .v-input__control {
  background: transparent !important;
}

.dark-field ::v-deep .v-input__slot {
  background: var(--ql-input-bg) !important;
  border-radius: 10px;
}

.dark-field ::v-deep fieldset {
  border-color: var(--ql-border-strong) !important;
  transition: border-color .2s ease;
}

.dark-field.v-input--is-focused ::v-deep fieldset {
  border-color: var(--ql-accent) !important;
}

.dark-field ::v-deep input {
  color: var(--ql-text) !important;
  caret-color: var(--ql-accent) !important;
}

.dark-field ::v-deep .v-label {
  color: var(--ql-muted) !important;
}

.dark-field ::v-deep .v-icon {
  color: var(--ql-faint) !important;
}

.dark-field.v-input--is-focused ::v-deep .v-icon {
  color: var(--ql-accent) !important;
}

/* ==========================================
   CHROME AUTOFILL FIX
========================================== */

.dark-field ::v-deep input:-webkit-autofill,
.dark-field ::v-deep input:-webkit-autofill:hover,
.dark-field ::v-deep input:-webkit-autofill:focus,
.dark-field ::v-deep textarea:-webkit-autofill,
.dark-field ::v-deep select:-webkit-autofill {

  -webkit-text-fill-color: var(--ql-text) !important;

  caret-color: var(--ql-accent) !important;

  -webkit-box-shadow: 0 0 0 1000px var(--ql-input-bg) inset !important;
  box-shadow: 0 0 0 1000px var(--ql-input-bg) inset !important;

  transition: background-color 9999s ease-in-out 0s;
}

/* ==========================================
   READONLY FIELD
========================================== */

.dark-field.v-input--is-disabled ::v-deep .v-input__slot,
.dark-field input[readonly] {
  opacity: 1 !important;
}

.dark-field input[readonly] {
  color: var(--ql-text-2) !important;
}

</style>
