<template>
  <div class="login" :class="isDark ? 'login--dark' : 'login--light'">
    <!-- ARTWORK PANEL: static/images/login.png -->
    <aside class="hero">
      <img class="hero-art" src="/logo/login.png" alt="">

      <div class="hero-copy">
        <img class="hero-logo" src="/logo/quizlanka-logo1.png" alt="QuizLanka AI">
        <h2>Manage learning in three languages.</h2>
        <p class="greeting">
          <span lang="si">ආයුබෝවන්</span>
          <span lang="ta">வணக்கம்</span>
          <span lang="en">Welcome</span>
        </p>
      </div>
    </aside>

    <!-- FORM PANEL -->
    <main class="panel">
      <v-btn
        icon
        class="theme-toggle"
        :title="isDark ? 'Switch to light mode' : 'Switch to night mode'"
        :aria-label="isDark ? 'Switch to light mode' : 'Switch to night mode'"
        @click="toggleTheme"
      >
        <v-icon size="21">
          {{ isDark ? 'mdi-weather-sunny' : 'mdi-weather-night' }}
        </v-icon>
      </v-btn>

      <div class="form-wrap">
        <img class="mobile-logo" :src="logoSrc" alt="QuizLanka AI">

        <h1>Sign in to Admin Console</h1>
        <p class="lead">
          Use your staff email and password.
        </p>

        <v-alert
          v-if="errorMessage"
          type="error"
          text
          dense
          role="alert"
          class="mb-5"
        >
          {{ errorMessage }}
        </v-alert>

        <v-form ref="form" @submit.prevent="login">
          <label for="login-email" class="field-label">Email</label>
          <v-text-field
            id="login-email"
            v-model="email"
            type="email"
            name="email"
            autocomplete="username"
            placeholder="name@example.com"
            prepend-inner-icon="mdi-email-outline"
            spellcheck="false"
            autocapitalize="off"
            autofocus
            outlined
            hide-details="auto"
            class="field mb-5"
            :disabled="loading"
            :rules="[rules.required, rules.email]"
          />

          <div class="label-row">
            <label for="login-password" class="field-label">Password</label>
            <nuxt-link to="/forgot-password" class="forgot">
              Forgot password?
            </nuxt-link>
          </div>
          <v-text-field
            id="login-password"
            v-model="password"
            :type="showPassword ? 'text' : 'password'"
            name="password"
            autocomplete="current-password"
            placeholder="Enter your password"
            prepend-inner-icon="mdi-lock-outline"
            outlined
            hide-details="auto"
            class="field"
            :disabled="loading"
            :rules="[rules.required]"
            @keydown="checkCapsLock"
            @keyup="checkCapsLock"
            @blur="capsLock = false"
          >
            <template #append>
              <v-btn
                icon
                small
                type="button"
                :aria-label="showPassword ? 'Hide password' : 'Show password'"
                @click="showPassword = !showPassword"
              >
                <v-icon size="20">
                  {{ showPassword ? 'mdi-eye-off-outline' : 'mdi-eye-outline' }}
                </v-icon>
              </v-btn>
            </template>
          </v-text-field>

          <div v-if="capsLock" class="caps" role="status">
            Caps Lock is on
          </div>

          <v-checkbox
            v-model="rememberMe"
            label="Keep me signed in on this device"
            hide-details
            :color="isDark ? '#22D3EE' : '#0E7490'"
            class="remember"
          />

          <v-btn
            block
            depressed
            type="submit"
            height="50"
            class="submit"
            :loading="loading"
          >
            Sign in
          </v-btn>
        </v-form>

        <p class="secure">
          <v-icon size="15" class="mr-1">
            mdi-shield-lock-outline
          </v-icon>
          For authorised staff only
        </p>
      </div>
    </main>
  </div>
</template>

<script>
export default {
  layout: 'auth',
  middleware: 'guest',

  data () {
    return {
      email: '',
      password: '',
      rememberMe: false,
      showPassword: false,
      capsLock: false,
      loading: false,
      errorMessage: '',
      rules: {
        required: v => !!v || 'This field is required',
        email: v => /.+@.+\..+/.test(v) || 'Enter a valid email'
      }
    }
  },

  computed: {
    isDark () {
      return this.$vuetify.theme.dark
    },
    logoSrc () {
      return this.isDark ? '/logo/quizlanka-logo1.png' : '/logo/quizlanka-logo2.png'
    }
  },

  mounted () {
    // Same key and default as the admin layout
    let saved = null
    try { saved = localStorage.getItem('ql-theme') } catch (e) {}
    this.$vuetify.theme.dark = saved ? saved === 'dark' : true
  },

  methods: {
    toggleTheme () {
      const dark = !this.isDark
      this.$vuetify.theme.dark = dark
      try { localStorage.setItem('ql-theme', dark ? 'dark' : 'light') } catch (e) {}
    },

    checkCapsLock (event) {
      if (event.getModifierState) {
        this.capsLock = event.getModifierState('CapsLock')
      }
    },

    async login () {
      this.errorMessage = ''

      if (this.$refs.form && !this.$refs.form.validate()) {
        return
      }

      this.loading = true

      try {
        const res = await this.$axios.post('/auth/login', {
          email: this.email,
          password: this.password
        })

        const token = res.data.token
        const user = res.data.user
        const roles = res.data.roles || []
        const permissions = res.data.permissions || []

        // Save authentication data
        this.$store.commit('auth/SET_TOKEN', token)
        this.$store.commit('auth/SET_USER', user)

        const storage = this.rememberMe ? localStorage : sessionStorage

        storage.setItem('token', token)
        storage.setItem('user', JSON.stringify(user))
        storage.setItem('roles', JSON.stringify(roles))
        storage.setItem('permissions', JSON.stringify(permissions))

        if (roles.includes('admin')) {
          this.$router.push('/dashboard')
        } else if (roles.includes('teacher')) {
          this.$router.push('/teacher/dashboard')
        } else {
          this.errorMessage = 'You do not have access to this portal.'

          storage.removeItem('token')
          storage.removeItem('user')
          storage.removeItem('roles')
          storage.removeItem('permissions')

          this.$store.commit('auth/SET_TOKEN', null)
          this.$store.commit('auth/SET_USER', null)
        }
      } catch (error) {
        this.errorMessage = error.response?.data?.message ||
          'Login failed. Please check your credentials.'
      } finally {
        this.loading = false
      }
    }
  },

  head () {
    return {
      title: 'Sign in',
      link: [{
        hid: 'ql-fonts',
        rel: 'stylesheet',
        href: 'https://fonts.googleapis.com/css2?family=Inter:wght@400;500;600;700&family=Sora:wght@600;700&family=Noto+Sans+Sinhala:wght@400;500;600;700&family=Noto+Sans+Tamil:wght@400;500;600;700&display=swap'
      }]
    }
  }
}
</script>

<style scoped>
.login {
  --bg: #0B1120;
  --field: #111A2E;
  --text: #F1F5F9;
  --muted: #94A3B8;
  --line: #2A3650;
  --accent: #22D3EE;
  --on-accent: #06121F;

  display: grid;
  grid-template-columns: minmax(0, 1fr) minmax(420px, 34%);
  width: 100%;
  min-height: 100vh;
  background: var(--bg);
  color: var(--text);
}
.login--light {
  --bg: #FFFFFF;
  --field: #F8FAFC;
  --text: #0F172A;
  --muted: #526077;
  --line: #CBD5E1;
  --accent: #0E7490;
  --on-accent: #FFFFFF;
}

/* Fonts: the browser picks Sinhala/Tamil glyphs from the fallbacks */
.login,
.login ::v-deep input,
.login ::v-deep label,
.login ::v-deep .v-btn,
.login ::v-deep .v-messages,
.login ::v-deep .v-alert {
  font-family: 'Inter', 'Noto Sans Sinhala', 'Noto Sans Tamil', sans-serif !important;
  letter-spacing: 0 !important;
}
.login h1,
.login h2 {
  font-family: 'Sora', 'Noto Sans Sinhala', 'Noto Sans Tamil', sans-serif;
  line-height: 1.3;
}

/* Artwork panel: stays navy in both themes, like the image */
.hero {
  position: relative;
  overflow: hidden;
  background: #020B2C;
  color: #F8FAFC;
}
/* Anchored bottom right so the laptop and books are never cut off */
.hero-art {
  position: absolute;
  right: 0;
  bottom: 0;
  width: min(135%, 150vh);
  max-width: none;
  -webkit-mask-image: linear-gradient(transparent, #000 18%), linear-gradient(90deg, transparent, #000 14%);
  -webkit-mask-composite: source-in;
  mask-image: linear-gradient(transparent, #000 18%), linear-gradient(90deg, transparent, #000 14%);
  mask-composite: intersect;
}
.hero-copy { position: relative; padding: 40px 48px; max-width: 460px; }
.hero-logo { display: block; width: 200px; height: 58px; margin-bottom: 24px; object-fit: contain; object-position: left; }
.hero h2 { margin-bottom: 14px; font-size: clamp(24px, 2.2vw, 34px); }
.greeting { display: flex; flex-wrap: wrap; gap: 20px; font-size: 14px; color: #BFD0F5; }

/* Form panel */
.panel {
  position: relative;
  display: flex;
  align-items: center;
  justify-content: center;
  padding: 72px 24px 40px;
}
.theme-toggle { position: absolute; top: 20px; right: 20px; color: var(--muted) !important; }
.form-wrap { width: 100%; max-width: 380px; }
.mobile-logo { display: none; width: 200px; height: 58px; margin: 0 auto 32px; object-fit: contain; }
h1 { font-size: 24px; margin-bottom: 6px; }
.lead { color: var(--muted); font-size: 14px; margin-bottom: 28px; }

.label-row { display: flex; justify-content: space-between; align-items: center; }
.field-label { display: block; margin-bottom: 7px; font-size: 13px; font-weight: 600; }
.forgot { margin-bottom: 7px; font-size: 13px; color: var(--accent); text-decoration: none; }
.forgot:hover { text-decoration: underline; }

.field ::v-deep .v-input__slot { background: var(--field) !important; border-radius: 10px; }
.field ::v-deep fieldset { border-color: var(--line); border-radius: 10px; }
.field.v-input--is-focused ::v-deep fieldset { border: 2px solid var(--accent); }
.field.error--text ::v-deep fieldset { border-color: #EF4444; }
.field ::v-deep input { color: var(--text) !important; caret-color: var(--accent); }
.field ::v-deep input::placeholder { color: var(--muted); opacity: .75; }
.field ::v-deep .v-icon { color: var(--muted); }
.field ::v-deep input:-webkit-autofill {
  -webkit-text-fill-color: var(--text);
  -webkit-box-shadow: 0 0 0 100px var(--field) inset;
}

.caps { margin-top: 8px; font-size: 12.5px; color: var(--muted); }
.remember { margin: 18px 0 24px; padding: 0; }
.remember ::v-deep label { font-size: 13.5px; color: var(--muted); }

.submit {
  background: var(--accent) !important;
  color: var(--on-accent) !important;
  border-radius: 10px;
  font-size: 15px;
  font-weight: 700;
  text-transform: none;
}
.forgot:focus-visible,
.submit:focus-visible { outline: 2px solid var(--accent); outline-offset: 3px; }
.secure { margin-top: 28px; text-align: center; font-size: 12.5px; color: var(--muted); }
.secure .v-icon { color: var(--muted); }

@media (max-height: 800px) and (min-width: 960px) {
  .hero-copy { padding: 24px 32px; max-width: 360px; }
  .hero-logo { margin-bottom: 10px; }
  .hero h2 { font-size: 22px; }
}

/* Tablet and phone: artwork becomes a banner above the form */
@media (max-width: 959px) {
  .login { grid-template-columns: 1fr; grid-template-rows: auto 1fr; }
  .hero { height: clamp(180px, 34vw, 300px); }
  .hero-art { width: 100%; height: 100%; object-fit: cover; object-position: 75% 65%; -webkit-mask-image: none; mask-image: none; }
  .hero-copy { display: none; }
  .panel { align-items: flex-start; padding-top: 64px; }
  .theme-toggle { top: 12px; right: 12px; }
  .mobile-logo { display: block; margin-top: -24px; }
}
</style>
