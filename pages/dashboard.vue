<template>
  <div class="dash">
    <!-- Header -->
    <header class="dash-head">
      <div>
        <h1 class="page-title">
          {{ greeting }}, {{ adminName }}
        </h1>
        <p class="page-subtitle">
          <template v-if="loading && !updatedAt">
            Loading dashboard…
          </template>
          <template v-else>
            Updated {{ updatedLabel }}.
          </template>
        </p>
      </div>

      <div class="head-actions">
        <span class="today-chip">
          <v-icon size="16" class="mr-1" style="color: var(--ql-cyan)">mdi-calendar-blank-outline</v-icon>
          {{ todayLabel }}
        </span>
        <v-btn class="refresh-btn" depressed :loading="loading" @click="loadDashboard">
          <v-icon left size="18">
            mdi-refresh
          </v-icon>
          Refresh
        </v-btn>
      </div>
    </header>

    <v-alert
      v-if="!loading && missingKeys.length"
      type="warning"
      dense
      text
      class="mb-6"
    >
      {{ missingKeys.length }} {{ missingKeys.length === 1 ? 'count' : 'counts' }} couldn't be loaded and show a dash.
      <a href="#" class="retry-link" @click.prevent="loadDashboard">Try again</a>
    </v-alert>

    <!-- People and schools -->
    <section class="people" aria-label="Students, job seekers and schools">
      <v-alert
        v-if="!loading && !overview.ok"
        type="warning"
        dense
        text
        class="mb-4"
      >
        Couldn't load the registration summary.
        <a href="#" class="retry-link" @click.prevent="loadDashboard">Try again</a>
      </v-alert>

      <div class="people-band">
        <div v-for="p in peopleStats" :key="p.key" class="person-stat">
          <div class="person-label">
            <v-icon size="18" class="mr-2" :style="{ color: p.color }">
              {{ p.icon }}
            </v-icon>
            {{ p.label }}
          </div>
          <div class="person-number">
            <span v-if="loading && p.value === null" class="skeleton skeleton--big" />
            <template v-else>
              {{ p.value === null ? '—' : formatNumber(p.value) }}
            </template>
          </div>
          <p class="person-sub">
            {{ p.sub }}
          </p>
        </div>
      </div>

      <div class="people-lists">
        <div class="people-panel people-panel--fill">
          <h2 class="block-title">
            Registered users
          </h2>
          <p class="chart-sub">
            Students and job seekers
          </p>
          <span v-if="loading && !userChart.segments.length" class="skeleton skeleton--donut" />
          <p v-else-if="!userChart.segments.length" class="muted">
            User numbers aren't available right now.
          </p>
          <div v-else class="donut-wrap">
            <div class="donut" role="img" :aria-label="userChartAria">
              <svg viewBox="0 0 42 42" aria-hidden="true">
                <circle
                  class="donut-track"
                  cx="21"
                  cy="21"
                  r="15.9155"
                  fill="none"
                  stroke-width="5"
                />
                <circle
                  v-for="s in userChart.segments"
                  :key="s.key"
                  class="donut-seg"
                  cx="21"
                  cy="21"
                  r="15.9155"
                  fill="none"
                  stroke-width="5"
                  :style="{ stroke: s.color }"
                  :stroke-dasharray="s.dash + ' ' + (100 - s.dash)"
                  :stroke-dashoffset="25 + s.offset"
                />
              </svg>
              <div class="donut-center">
                <b>{{ formatNumber(userChart.total) }}</b>
                <span>users</span>
              </div>
            </div>
            <ul class="legend legend--col">
              <li v-for="s in userChart.segments" :key="s.key">
                <span class="dot" :style="{ background: s.color }" />
                {{ s.label }}
                <b>{{ formatNumber(s.value) }}</b>
                ({{ s.pct }}%)
              </li>
            </ul>
          </div>
        </div>
        <div class="people-panel">
          <h2 class="block-title">
            Upcoming exams
          </h2>
          <p v-if="!loading && !upcomingList.length" class="muted">
            No upcoming exams are scheduled.
          </p>
          <ul v-else class="tl" tabindex="0" aria-label="Upcoming exams">
            <li v-for="e in upcomingList" :key="e.id" class="tl-item">
              <span class="tl-date">
                <small>{{ e.month }}</small>
                <b>{{ e.day }}</b>
              </span>
              <span class="tl-body">
                <span class="tl-name">{{ e.name }}</span>
                <span class="tl-meta" :title="e.note">
                  {{ e.category }}<template v-if="e.note"> · {{ e.note }}</template>
                </span>
              </span>
              <span class="tl-in">{{ e.inLabel }}</span>
            </li>
          </ul>
        </div>
      </div>

      <div class="people-lists">
        <div class="people-panel">
          <h2 class="block-title">
            Top schools by students
          </h2>
          <p class="chart-sub">
            Schools with the most registered students
          </p>
          <span v-if="loading && !insights.ok" class="skeleton skeleton--chart" />
          <p v-else-if="!insights.ok" class="muted">
            School numbers aren't available right now.
          </p>
          <p v-else-if="!topSchools.length" class="muted">
            No students have registered with a school yet.
          </p>
          <ol v-else class="lb" aria-label="Top schools by registered students">
            <li
              v-for="(sc, i) in topSchools"
              :key="sc.id + '-' + i"
              class="lb-row"
              :class="'lb-r' + Math.min(i + 1, 4)"
            >
              <span class="lb-rank">{{ i + 1 }}</span>
              <span class="lb-main">
                <span class="lb-name" :title="sc.name">{{ sc.name }}</span>
                <span class="lb-district">
                  <v-icon size="14">mdi-map-marker-outline</v-icon>
                  {{ sc.district || 'District not set' }}
                </span>
              </span>
              <span class="lb-count">
                <b>{{ formatNumber(sc.students) }}</b>
                <small>{{ sc.students === 1 ? 'student' : 'students' }}</small>
              </span>
            </li>
          </ol>
        </div>
        <div class="people-panel people-panel--fill">
          <h2 class="block-title">
            Registrations by district
          </h2>
          <p class="chart-sub">
            Districts ranked by registered {{ districtMetric }}
          </p>
          <span v-if="loading && !insights.ok" class="skeleton skeleton--chart" />
          <p v-else-if="!insights.ok" class="muted">
            District numbers aren't available right now.
          </p>
          <p v-else-if="!districtRows.length" class="muted">
            No district data yet.
          </p>
          <div v-else class="vcols" role="img" :aria-label="districtAria">
            <div v-for="d in districtCols" :key="d.id" class="vcol" :title="d.title">
              <span class="vcol-val">{{ formatNumber(d.value) }}</span>
              <span class="vcol-track">
                <span class="vcol-fill" :style="{ height: d.pct + '%' }" />
              </span>
              <span class="vcol-label">{{ d.name }}</span>
            </div>
          </div>
          <p v-if="districtMore" class="muted">
            + {{ districtMore }} more {{ districtMore === 1 ? 'district' : 'districts' }}
          </p>
        </div>
      </div>

      <div v-if="distTabs.length" class="people-lists">
        <div class="people-panel people-panel--wide">
          <div class="dist-head">
            <h2 class="block-title">
              Students {{ activeDist.title }}
            </h2>
            <div v-if="distTabs.length > 1" class="tabs" role="tablist">
              <button
                v-for="t in distTabs"
                :key="t.key"
                type="button"
                class="tab"
                :class="{ 'is-on': activeDist.key === t.key }"
                role="tab"
                :aria-selected="activeDist.key === t.key ? 'true' : 'false'"
                @click="distView = t.key"
              >
                {{ t.label }}
              </button>
            </div>
          </div>

          <div class="stack" role="img" :aria-label="'Students ' + activeDist.title">
            <span
              v-for="r in distRows"
              :key="r.label"
              class="stack-seg"
              :style="{ width: r.share + '%', background: r.color }"
              :title="r.label + ': ' + r.students"
            />
          </div>

          <ul class="stack-legend">
            <li v-for="r in distRows" :key="'l' + r.label">
              <span class="dot" :style="{ background: r.color }" />
              <span class="stack-name">{{ r.label }}</span>
              <b>{{ formatNumber(r.students) }}</b>
              <small>{{ r.sharePct }}%</small>
            </li>
          </ul>
          <p class="muted">
            {{ formatNumber(distTotal) }} students counted.
          </p>
        </div>
      </div>
    </section>

    <!-- Ledger: every module -->
    <section class="ledger">
      <div
        v-for="sec in sections"
        :key="sec.id"
        class="ledger-panel"
        :style="{ '--accent': sec.color }"
      >
        <h2 class="ledger-title">
          {{ sec.title }}
        </h2>

        <nuxt-link
          v-for="row in sec.rows"
          :key="row.key"
          :to="row.to"
          class="ledger-row"
        >
          <v-icon size="18" class="row-icon" :style="{ color: sec.color }">
            {{ row.icon }}
          </v-icon>

          <span class="row-main">
            <span class="row-label">{{ row.label }}</span>
            <small v-if="row.sub" class="row-sub">{{ row.sub }}</small>
            <span v-if="row.split" class="split" aria-hidden="true">
              <span class="split-fill" :style="{ width: row.split + '%' }" />
            </span>
          </span>

          <span class="row-value">
            <span v-if="loading && row.value === null" class="skeleton skeleton--sm" />
            <template v-else>{{ row.value === null ? '—' : formatNumber(row.value) }}</template>
          </span>
        </nuxt-link>
      </div>
    </section>
  </div>
</template>

<script>
/*
 * Route map: change these if your page paths differ.
 */
const ROUTES = {
  lessons: '/lessons',
  materials: '/materials',
  manualQuizzes: '/questions/quiz-entry',
  pastPapers: '/questions/past-paper',
  govCategories: '/Government Exams/government-exam-categories',
  govExams: '/Government Exams/government-exams',
  govSubjects: '/Government Exams/government-exam-subjects',
  gazettes: '/Government Exams/gazette-news'
}

/* Segment colours for the grade / stream split. */
const DIST_COLORS = [
  'var(--ql-cyan)',
  'var(--ql-violet)',
  'var(--ql-green)',
  'var(--ql-amber)',
  'var(--ql-red)',
  'var(--ql-slate)'
]

/*
 * Every count is read from the `total` of a list endpoint (per_page=1 keeps the
 * payload tiny). Plain arrays are counted by length.
 */
const METRICS = [
  { key: 'lessons', url: '/admin/lessons' },
  { key: 'materials', url: '/admin/materials' },

  { key: 'manualQuizzes', url: '/admin/manual-quizzes' },
  { key: 'pastPapers', url: '/admin/past-papers' },

  { key: 'govCategories', url: '/admin/government-exam-categories' },
  { key: 'govExams', url: '/admin/government-exams' },
  { key: 'govExamsActive', url: '/admin/government-exams', params: { is_active: 1 } },
  { key: 'govSubjects', url: '/admin/government-exam-subjects' },
  { key: 'govSubjectsActive', url: '/admin/government-exam-subjects', params: { is_active: 1 } },

  { key: 'gazettes', url: '/admin/news-gazettes' },
  { key: 'gazettesActive', url: '/admin/news-gazettes', params: { is_active: 1 } }
]

function optNum (row, keys) {
  for (const k of keys) {
    if (row[k] !== undefined && row[k] !== null && row[k] !== '' && !isNaN(Number(row[k]))) { return Number(row[k]) }
  }
  return null
}

const asList = v => (Array.isArray(v) ? v : [])

const toBucket = b => ({
  label: String(b.label || b.name || b.grade || b.stream || ''),
  students: optNum(b, ['students', 'students_count', 'student_count']) || 0
})

/* Reads `top_schools` and `registrations_by_district` from /home/overview (`grades` / `streams` are optional). */
function parseInsights (body) {
  const r = (body && body.data !== undefined ? body.data : body) || {}
  return {
    topSchools: asList(r.top_schools).map((x, i) => ({
      id: x.id !== undefined ? x.id : i,
      name: x.school || x.name || x.school_name || 'School',
      district: x.district || x.district_name || '',
      students: optNum(x, ['students', 'students_count', 'student_count']) || 0
    })),
    districts: asList(r.registrations_by_district || r.districts)
      .map((x, i) => ({
        id: x.id !== undefined ? x.id : i,
        name: x.name || x.district || x.district_name || '',
        students: optNum(x, ['students', 'students_count', 'student_count', 'registered_students']),
        schools: optNum(x, ['schools', 'schools_count', 'school_count', 'registered_schools'])
      }))
      .filter(x => x.name),
    grades: asList(r.grades).map(toBucket).filter(x => x.label),
    streams: asList(r.streams).map(toBucket).filter(x => x.label)
  }
}

/* Accepts `{ data: [...] }`, `{ data: { data: [...], total } }` or a bare array. */
function unwrapList (body) {
  const r = body && body.data !== undefined ? body.data : body
  if (Array.isArray(r)) { return { items: r, total: r.length } }
  if (r && Array.isArray(r.data)) {
    return { items: r.data, total: Number(r.total !== undefined ? r.total : r.data.length) }
  }
  return { items: [], total: 0 }
}

const settle = p => p.then(value => ({ ok: true, value }), () => ({ ok: false }))

export default {

  middleware: 'auth',

  data () {
    return {
      loading: true,
      updatedAt: null,
      counts: {},
      backend: {},
      overview: { ok: false, statistics: null, upcoming: [] },
      insights: { ok: false, topSchools: [], districts: [], grades: [], streams: [] },
      distView: 'grade'
    }
  },

  computed: {
    adminName () {
      return this.$store.state.auth.user?.name || 'Admin'
    },

    greeting () {
      const hour = new Date().getHours()
      if (hour < 12) { return 'Good morning' }
      if (hour < 18) { return 'Good afternoon' }
      return 'Good evening'
    },

    todayLabel () {
      return new Date().toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
    },

    updatedLabel () {
      if (!this.updatedAt) { return '' }
      return this.updatedAt.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
    },

    missingKeys () {
      return METRICS.map(m => m.key).filter(k => this.num(k) === null)
    },

    /* ---------- Students, job seekers, schools ---------- */
    peopleStats () {
      const st = this.overview.statistics
      const fromOverview = key => (st && st[key] !== undefined && st[key] !== null ? Number(st[key]) : null)

      const students = fromOverview('registered_students') !== null
        ? fromOverview('registered_students')
        : this.pick(['students', 'total_students', 'registered_students'])
      const jobSeekers = fromOverview('registered_job_seekers') !== null
        ? fromOverview('registered_job_seekers')
        : this.pick(['job_seekers', 'total_job_seekers', 'registered_job_seekers'])

      const schools = fromOverview('registered_schools')
      const districtCount = this.insights.districts.length

      const newTotal = fromOverview('new_users_this_month')

      return [
        {
          key: 'students',
          label: 'Registered students',
          icon: 'mdi-account-school-outline',
          color: 'var(--ql-cyan)',
          value: students,
          sub: students === null ? 'Not available right now' : 'School and A/L students'
        },
        {
          key: 'jobSeekers',
          label: 'Registered job seekers',
          icon: 'mdi-briefcase-search-outline',
          color: 'var(--ql-green)',
          value: jobSeekers,
          sub: jobSeekers === null ? 'Not available right now' : 'Government exam candidates'
        },
        {
          key: 'newUsers',
          label: 'New this month',
          icon: 'mdi-account-plus-outline',
          color: 'var(--ql-amber)',
          value: newTotal,
          sub: newTotal === null ? 'Not available right now' : 'Students and job seekers'
        },
        {
          key: 'schools',
          label: 'Registered schools',
          icon: 'mdi-domain',
          color: 'var(--ql-violet)',
          value: schools,
          sub: schools === null
            ? 'Not available right now'
            : (districtCount ? `Across ${this.formatNumber(districtCount)} districts` : 'Schools with registered students')
        }
      ]
    },

    /* Donut chart: students vs job seekers. Drawn with plain SVG, no chart library. */
    userChart () {
      const students = this.peopleStats.find(p => p.key === 'students')
      const jobSeekers = this.peopleStats.find(p => p.key === 'jobSeekers')
      if (!students || !jobSeekers || students.value === null || jobSeekers.value === null) {
        return { total: 0, segments: [] }
      }

      const parts = [
        { key: 'students', label: 'Students', color: students.color, value: students.value },
        { key: 'jobSeekers', label: 'Job seekers', color: jobSeekers.color, value: jobSeekers.value }
      ]
      const total = parts[0].value + parts[1].value
      if (!total) { return { total: 0, segments: [] } }

      let acc = 0
      const segments = parts.map((p) => {
        const pct = (p.value / total) * 100
        const seg = {
          ...p,
          pct: Math.round(pct),
          dash: this.loading ? 0 : pct,
          offset: -acc
        }
        acc += pct
        return seg
      })
      return { total, segments }
    },

    userChartAria () {
      return this.userChart.segments.map(s => `${s.label} ${s.value}`).join(', ') || 'Registered users'
    },

    /* ---------- Schools, districts, grades (from the insights endpoint) ---------- */
    topSchools () {
      const list = this.insights.topSchools.slice().sort((a, b) => b.students - a.students).slice(0, 10)
      const max = Math.max(1, ...list.map(x => x.students))
      return list.map(x => ({ ...x, pct: this.loading ? 0 : Math.round((x.students / max) * 100) }))
    },

    districtMetric () {
      return this.insights.districts.some(d => (d.students || 0) > 0) ? 'students' : 'schools'
    },

    districtRows () {
      const key = this.districtMetric
      const other = key === 'students' ? 'schools' : 'students'
      const list = this.insights.districts
        .map(d => ({ id: d.id, name: d.name, value: d[key] || 0, other: d[other] }))
        .sort((a, b) => b.value - a.value)
      const max = Math.max(1, ...list.map(d => d.value))
      return list.map(d => ({
        ...d,
        caption: d.other === null ? '' : `${this.formatNumber(d.other)} ${other}`,
        pct: this.loading ? 0 : Math.round((d.value / max) * 100)
      }))
    },

    districtCols () {
      return this.districtRows.slice(0, 8).map(d => ({
        ...d,
        title: `${d.name}: ${this.formatNumber(d.value)} ${this.districtMetric}${d.caption ? ' · ' + d.caption : ''}`
      }))
    },

    districtMore () {
      return Math.max(0, this.districtRows.length - 8)
    },

    districtAria () {
      return this.districtCols.map(d => `${d.name} ${d.value}`).join(', ')
    },

    distTabs () {
      const tabs = []
      if (this.insights.grades.length) { tabs.push({ key: 'grade', label: 'Grade', title: 'by grade', rows: this.insights.grades }) }
      if (this.insights.streams.length) { tabs.push({ key: 'stream', label: 'Stream', title: 'by stream', rows: this.insights.streams }) }
      return tabs
    },

    activeDist () {
      return this.distTabs.find(t => t.key === this.distView) || this.distTabs[0] || null
    },

    distRows () {
      const t = this.activeDist
      if (!t) { return [] }
      const total = t.rows.reduce((sum, r) => sum + r.students, 0) || 1
      return t.rows.map((r, i) => ({
        ...r,
        color: DIST_COLORS[i % DIST_COLORS.length],
        share: this.loading ? 0 : (r.students / total) * 100,
        sharePct: Math.round((r.students / total) * 1000) / 10
      }))
    },

    distTotal () {
      return this.distRows.reduce((sum, r) => sum + r.students, 0)
    },

    upcomingList () {
      const today = new Date()
      today.setHours(0, 0, 0, 0)

      return this.overview.upcoming
        .map((e) => {
          const date = new Date(`${String(e.exam_date || '').slice(0, 10)}T00:00:00`)
          const valid = !isNaN(date.getTime())
          const days = valid ? Math.round((date - today) / 86400000) : null
          let inLabel = ''
          if (days !== null) {
            if (days === 0) { inLabel = 'Today' } else if (days > 0) { inLabel = `in ${days} ${days === 1 ? 'day' : 'days'}` } else { inLabel = `${-days} days ago` }
          }
          return {
            id: e.id,
            time: valid ? date.getTime() : Infinity,
            name: (e.exam && e.exam.name) || 'Exam',
            category: (e.category && e.category.name) || '',
            note: e.note || '',
            month: valid ? date.toLocaleDateString(undefined, { month: 'short' }).toUpperCase() : '',
            day: valid ? date.getDate() : '',
            dateLabel: valid ? date.toLocaleDateString(undefined, { month: 'short', day: 'numeric', year: 'numeric' }) : '',
            inLabel
          }
        })
        .sort((a, b) => a.time - b.time)
    },

    /* ---------- Ledger ---------- */
    sections () {
      return [
        {
          id: 'curriculum',
          title: 'School curriculum',
          color: 'var(--ql-cyan)',
          rows: [
            { key: 'lessons', label: 'Lessons', icon: 'mdi-bookshelf', to: ROUTES.lessons, value: this.num('lessons') },
            { key: 'materials', label: 'Study materials', icon: 'mdi-file-pdf-box', to: ROUTES.materials, value: this.num('materials') }
          ]
        },
        {
          id: 'government',
          title: 'Government exams',
          color: 'var(--ql-green)',
          rows: [
            { key: 'govCategories', label: 'Categories', icon: 'mdi-shape-outline', to: ROUTES.govCategories, value: this.num('govCategories') },
            this.activeRow('govExams', 'Exams', 'mdi-book-education-outline', ROUTES.govExams, 'govExamsActive'),
            this.activeRow('govSubjects', 'Exam subjects', 'mdi-book-open-variant', ROUTES.govSubjects, 'govSubjectsActive')
          ]
        },
        {
          id: 'practice',
          title: 'Quizzes, papers and news',
          color: 'var(--ql-violet)',
          rows: [
            { key: 'manualQuizzes', label: 'Manual quizzes', icon: 'mdi-clipboard-list-outline', to: ROUTES.manualQuizzes, value: this.num('manualQuizzes') },
            { key: 'pastPapers', label: 'Past papers', icon: 'mdi-file-document-multiple-outline', to: ROUTES.pastPapers, value: this.num('pastPapers') },
            this.activeRow('gazettes', 'News and gazettes', 'mdi-newspaper-variant-outline', ROUTES.gazettes, 'gazettesActive')
          ]
        }
      ]
    }
  },

  mounted () {
    this.loadDashboard()
  },

  methods: {
    async loadDashboard () {
      this.loading = true

      const backendReq = settle(this.$axios.get('/admin/dashboard'))
      const metricReqs = METRICS.map(m => settle(this.fetchCount(m)))
      const extraReqs = Promise.all([
        this.fetchOverview().then((result) => {
          this.overview = result
          this.insights = { ok: result.ok, ...result.insights }
        })
      ])

      const [backendRes, ...metricRes] = await Promise.all([
        backendReq, ...metricReqs
      ])
      await extraReqs

      // `/admin/dashboard` stats are a fallback for anything a list endpoint can't give.
      this.backend = backendRes.ok && backendRes.value.data
        ? (backendRes.value.data.stats || {})
        : {}

      const counts = {}
      METRICS.forEach((m, i) => {
        counts[m.key] = metricRes[i].ok ? metricRes[i].value : null
      })
      this.counts = counts

      this.updatedAt = new Date()
      this.loading = false
    },

    /* Homepage summary: registered users, new users, top schools, districts and upcoming exams. */
    async fetchOverview () {
      try {
        const response = await this.$axios.get('/home/overview')
        const data = (response.data && response.data.data) || {}
        return {
          ok: true,
          statistics: data.statistics || null,
          upcoming: Array.isArray(data.upcoming_exams) ? data.upcoming_exams : [],
          insights: parseInsights(data)
        }
      } catch (error) {
        return {
          ok: false,
          statistics: null,
          upcoming: [],
          insights: { topSchools: [], districts: [], grades: [], streams: [] }
        }
      }
    },

    /* First backend stat that exists under any of these names. */
    pick (keys) {
      for (const key of keys) {
        const v = this.backend[key]
        if (v !== undefined && v !== null && !isNaN(Number(v))) { return Number(v) }
      }
      return null
    },

    async fetchCount (metric) {
      const response = await this.$axios.get(metric.url, {
        params: { ...(metric.params || {}), per_page: 1 }
      })
      return unwrapList(response.data).total
    },

    /* Live list total first, backend dashboard stat second, otherwise null. */
    num (key) {
      const live = this.counts[key]
      if (live !== null && live !== undefined) { return live }
      const fallback = this.backend[key]
      return fallback !== undefined && fallback !== null ? Number(fallback) : null
    },

    activeRow (key, label, icon, to, activeKey) {
      const total = this.num(key)
      const active = this.num(activeKey)
      const known = total !== null && active !== null
      return {
        key,
        label,
        icon,
        to,
        value: total,
        sub: known ? `${this.formatNumber(active)} active, ${this.formatNumber(Math.max(0, total - active))} inactive` : '',
        split: known && total ? Math.round((active / total) * 100) : 0
      }
    },

    formatNumber (value) {
      return new Intl.NumberFormat().format(value || 0)
    }
  }

}
</script>

<style scoped>
.dash {
  --ql-cyan: #22d3ee;
  --ql-green: #34d399;
  --ql-amber: #fbbf24;
  --ql-violet: #a78bfa;
  --ql-red: #fb7185;
  --ql-slate: #94a3b8;
  --ql-track: rgba(148, 163, 184, 0.2);
  width: 100%;
}

/* The Vuetify theme class lives outside this scoped component. */
.theme--light .dash {
  --ql-cyan: #0e7490;
  --ql-green: #059669;
  --ql-amber: #d97706;
  --ql-violet: #7c3aed;
  --ql-red: #e11d48;
  --ql-slate: #64748b;
}

/* ---------- Header ---------- */
.dash-head {
  display: flex;
  flex-wrap: wrap;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 28px;
}
.page-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 24px;
  margin: 0;
}
.page-subtitle {
  color: var(--ql-muted);
  font-size: 13.5px;
  margin: 4px 0 0;
}
.head-actions {
  display: flex;
  align-items: center;
  gap: 10px;
}
.today-chip {
  display: inline-flex;
  align-items: center;
  font-size: 12.5px;
  color: var(--ql-text-2);
  background: var(--ql-hover);
  border: 1px solid var(--ql-border);
  border-radius: 999px;
  padding: 6px 14px;
}
.refresh-btn {
  background: var(--ql-accent-soft) !important;
  color: var(--ql-accent) !important;
  font-weight: 600;
  text-transform: none;
  letter-spacing: 0;
  box-shadow: none !important;
}
.retry-link {
  color: inherit;
  font-weight: 600;
  text-decoration: underline;
  margin-left: 6px;
}

/* ---------- Shared pieces ---------- */
.block-title {
  color: var(--ql-text-2);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 14px;
}
.mini-title {
  color: var(--ql-muted);
  font-size: 13px;
  font-weight: 600;
  margin: 0 0 10px;
}
.muted {
  color: var(--ql-faint);
  font-size: 12.5px;
  margin: 8px 0 0;
}

.legend {
  display: flex;
  flex-wrap: wrap;
  gap: 8px 22px;
  list-style: none;
  padding: 0;
  margin: 14px 0 0;
  font-size: 13px;
  color: var(--ql-muted);
}
.legend b {
  color: var(--ql-text);
  font-weight: 700;
  margin-left: 4px;
  font-variant-numeric: tabular-nums;
}
.dot {
  display: inline-block;
  width: 9px;
  height: 9px;
  border-radius: 50%;
  margin-right: 7px;
}

.skeleton {
  display: inline-block;
  border-radius: 6px;
  vertical-align: middle;
  background: linear-gradient(90deg, var(--ql-track) 25%, var(--ql-hover) 37%, var(--ql-track) 63%);
  background-size: 400% 100%;
  animation: shimmer 1.4s ease infinite;
}
.skeleton--big { width: 120px; height: 44px; }
.skeleton--sm { width: 34px; height: 18px; }
@keyframes shimmer {
  0% { background-position: 100% 50%; }
  100% { background-position: 0 50%; }
}

.split {
  display: block;
  height: 4px;
  margin-top: 7px;
  border-radius: 999px;
  background: var(--ql-track);
  overflow: hidden;
}
.split-fill {
  display: block;
  height: 100%;
  border-radius: 999px;
  background: var(--accent);
  transition: width 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}

/* ---------- People ---------- */
.people {
  margin-bottom: 24px;
}
.people-band {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  background: var(--ql-surface);
  border: 1px solid var(--ql-border);
  border-radius: 14px;
  margin-bottom: 20px;
}
.person-stat {
  padding: 22px 26px;
}
.person-stat + .person-stat {
  border-left: 1px solid var(--ql-border);
}
.person-label {
  display: flex;
  align-items: center;
  color: var(--ql-text-2);
  font-size: 13.5px;
  font-weight: 600;
}
.person-number {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 42px;
  line-height: 1.15;
  margin-top: 8px;
  font-variant-numeric: tabular-nums;
  min-height: 48px;
}
.person-sub {
  color: var(--ql-muted);
  font-size: 12.5px;
  margin: 4px 0 0;
  min-height: 18px;
}

.people-lists {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 20px;
}
.people-panel--fill {
  display: flex;
  flex-direction: column;
}
.people-panel--fill .donut-wrap {
  flex: 1;
  justify-content: center;
}
.people-lists + .people-lists {
  margin-top: 20px;
}
.people-panel {
  background: var(--ql-surface);
  border: 1px solid var(--ql-border);
  border-radius: 14px;
  padding: 20px 22px;
}
.people-panel--wide {
  grid-column: 1 / -1;
}

/* ---------- Ledger ---------- */
.ledger {
  display: grid;
  grid-template-columns: repeat(auto-fit, minmax(300px, 1fr));
  gap: 20px;
  margin-bottom: 22px;
}
.ledger-panel {
  background: var(--ql-surface);
  border: 1px solid var(--ql-border);
  border-left: 3px solid var(--accent);
  border-radius: 6px 14px 14px 6px;
  padding: 20px 22px 12px;
}
.ledger-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 15px;
  font-weight: 600;
  margin: 0 0 8px;
}
.ledger-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 11px 10px;
  margin: 0 -10px;
  border-radius: 10px;
  text-decoration: none;
}
.ledger-row + .ledger-row {
  border-top: 1px solid var(--ql-row-line);
  border-radius: 0 0 10px 10px;
}
.ledger-row:hover,
.ledger-row:focus-visible {
  background: var(--ql-hover);
  outline: none;
}
.ledger-row:focus-visible {
  box-shadow: 0 0 0 2px var(--ql-accent);
}
.row-main {
  flex: 1;
  min-width: 0;
}
.row-label {
  display: block;
  color: var(--ql-text);
  font-size: 13.5px;
  font-weight: 500;
}
.row-sub {
  display: block;
  color: var(--ql-faint);
  font-size: 12px;
  margin-top: 1px;
}
.row-value {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 18px;
  font-variant-numeric: tabular-nums;
}

/* ---------- Donut chart ---------- */
.donut-wrap {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 14px 30px;
}
.donut {
  position: relative;
  width: 160px;
  height: 160px;
  flex-shrink: 0;
}
.donut svg {
  display: block;
  width: 100%;
  height: 100%;
}
.donut-track {
  stroke: var(--ql-track);
}
.donut-seg {
  transition: stroke-dasharray 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}
.donut-center {
  position: absolute;
  inset: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
}
.donut-center b {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 24px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.donut-center span {
  color: var(--ql-muted);
  font-size: 12px;
}
.legend--col {
  flex-direction: column;
  gap: 10px;
  margin: 0;
}
.skeleton--donut {
  width: 160px;
  height: 160px;
  border-radius: 50%;
}

/* ---------- Panel subtitle, loading block ---------- */
.chart-sub {
  color: var(--ql-muted);
  font-size: 12.5px;
  margin: -8px 0 14px;
}
.skeleton--chart {
  display: block;
  width: 100%;
  height: 250px;
  border-radius: 12px;
}
/* ---------- Rank extras, tabs ---------- */
.dist-head {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  justify-content: space-between;
  gap: 8px 12px;
}
.tabs {
  display: inline-flex;
  margin-bottom: 14px;
  padding: 3px;
  background: var(--ql-hover);
  border: 1px solid var(--ql-border);
  border-radius: 999px;
}
.tab {
  padding: 4px 14px;
  color: var(--ql-muted);
  font-size: 12.5px;
  font-weight: 600;
  background: transparent;
  border: 0;
  border-radius: 999px;
  cursor: pointer;
}
.tab.is-on {
  color: var(--ql-accent);
  background: var(--ql-accent-soft);
}
.tab:focus-visible {
  outline: 2px solid var(--ql-accent);
  outline-offset: 1px;
}

/* ---------- Leaderboard (top schools) ---------- */
.lb {
  list-style: none;
  margin: 0;
  padding: 0;
}
.lb-row {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 11px 12px;
  margin: 0 -12px;
  border-radius: 12px;
}
.lb-row + .lb-row {
  margin-top: 2px;
}
.lb-r1 {
  background: var(--ql-hover);
}
.lb-rank {
  flex: 0 0 30px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 30px;
  color: var(--ql-faint);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 13px;
  font-weight: 700;
  background: var(--ql-hover);
  border: 1px solid var(--ql-border);
  border-radius: 50%;
}
.lb-r1 .lb-rank {
  color: #f59e0b;
  background: rgba(245, 158, 11, 0.16);
  border-color: rgba(245, 158, 11, 0.4);
}
.lb-r2 .lb-rank {
  color: #94a3b8;
  background: rgba(148, 163, 184, 0.16);
  border-color: rgba(148, 163, 184, 0.4);
}
.lb-r3 .lb-rank {
  color: #ea580c;
  background: rgba(234, 88, 12, 0.14);
  border-color: rgba(234, 88, 12, 0.4);
}
.lb-main {
  flex: 1;
  display: flex;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
}
.lb-name {
  overflow: hidden;
  color: var(--ql-text);
  font-size: 13.5px;
  font-weight: 600;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.lb-district {
  display: flex;
  align-items: center;
  gap: 3px;
  color: var(--ql-faint);
  font-size: 12px;
}
.lb-district .v-icon {
  color: inherit;
}
.lb-count {
  display: flex;
  flex-direction: column;
  align-items: flex-end;
  line-height: 1.15;
}
.lb-count b {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 17px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.lb-count small {
  color: var(--ql-faint);
  font-size: 11px;
}

/* ---------- Column chart (districts) ---------- */
.vcols {
  display: flex;
  align-items: stretch;
  justify-content: center;
  gap: 14px;
  height: 250px;
  padding-top: 4px;
}
.people-panel--fill .vcols {
  flex: 1;
  height: auto;
  min-height: 250px;
}
.vcol {
  display: flex;
  flex: 1 1 0;
  flex-direction: column;
  align-items: center;
  gap: 8px;
  min-width: 0;
  max-width: 84px;
}
.vcol-val {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 14px;
  font-weight: 700;
  font-variant-numeric: tabular-nums;
}
.vcol-track {
  position: relative;
  flex: 1;
  width: 100%;
  max-width: 44px;
  overflow: hidden;
  background: var(--ql-track);
  border-radius: 12px;
}
.vcol-fill {
  position: absolute;
  right: 0;
  bottom: 0;
  left: 0;
  background: var(--ql-violet);
  border-radius: 12px 12px 0 0;
  box-shadow: inset 0 2px 0 rgba(255, 255, 255, 0.25);
  transition: height 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}
.vcol:hover .vcol-fill {
  filter: brightness(1.15);
}
.vcol-label {
  max-width: 100%;
  overflow: hidden;
  color: var(--ql-muted);
  font-size: 11.5px;
  text-overflow: ellipsis;
  white-space: nowrap;
}

/* ---------- Stacked bar (grade / stream) ---------- */
.stack {
  display: flex;
  height: 16px;
  margin: 6px 0 18px;
  overflow: hidden;
  background: var(--ql-track);
  border-radius: 999px;
}
.stack-seg {
  height: 100%;
  transition: width 0.9s cubic-bezier(0.22, 1, 0.36, 1);
}
.stack-seg + .stack-seg {
  box-shadow: -2px 0 0 var(--ql-surface-solid);
}
.stack-legend {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(200px, 1fr));
  gap: 10px 24px;
  list-style: none;
  margin: 0 0 14px;
  padding: 0;
}
.stack-legend li {
  display: flex;
  align-items: center;
  gap: 8px;
  min-width: 0;
  color: var(--ql-muted);
  font-size: 13px;
}
.stack-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.stack-legend b {
  color: var(--ql-text);
  font-variant-numeric: tabular-nums;
}
.stack-legend small {
  min-width: 40px;
  color: var(--ql-faint);
  font-size: 12px;
  text-align: right;
}

/* ---------- Timeline (upcoming exams) ---------- */
.tl {
  list-style: none;
  margin: 0;
  padding: 0 6px 0 0;
  max-height: 400px;
  overflow-y: auto;
}
.tl:focus-visible {
  outline: 2px solid var(--ql-accent);
  outline-offset: 2px;
  border-radius: 6px;
}
.tl-item {
  position: relative;
  display: flex;
  align-items: flex-start;
  gap: 14px;
  padding-bottom: 14px;
}
.tl-item:last-child {
  padding-bottom: 0;
}
.tl-item:not(:last-child)::before {
  content: '';
  position: absolute;
  top: 58px;
  bottom: 2px;
  left: 25px;
  width: 2px;
  background: var(--ql-border);
}
.tl-date {
  display: flex;
  flex: 0 0 52px;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  height: 56px;
  background: var(--ql-hover);
  border: 1px solid var(--ql-border);
  border-radius: 12px;
}
.tl-date small {
  color: var(--ql-cyan);
  font-size: 10.5px;
  font-weight: 700;
  letter-spacing: 0.08em;
}
.tl-date b {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 20px;
  font-weight: 700;
  line-height: 1.1;
}
.tl-body {
  display: flex;
  flex: 1;
  flex-direction: column;
  gap: 2px;
  min-width: 0;
  padding-top: 4px;
}
.tl-name {
  color: var(--ql-text);
  font-size: 13.5px;
  font-weight: 600;
}
.tl-meta {
  overflow: hidden;
  color: var(--ql-faint);
  font-size: 12px;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.tl-in {
  flex-shrink: 0;
  align-self: center;
  padding: 3px 10px;
  color: var(--ql-cyan);
  font-size: 12px;
  font-weight: 600;
  white-space: nowrap;
  background: var(--ql-hover);
  border: 1px solid var(--ql-border);
  border-radius: 999px;
}

/* ---------- Responsive ---------- */
@media (max-width: 1100px) {
  .people-band { grid-template-columns: repeat(2, minmax(0, 1fr)); }
  .person-stat:nth-child(odd) { border-left: 0; }
  .person-stat:nth-child(n + 3) { border-top: 1px solid var(--ql-border); }
}
@media (max-width: 960px) {
  .people-lists { grid-template-columns: minmax(0, 1fr); }
}
@media (max-width: 720px) {
  .people-band { grid-template-columns: minmax(0, 1fr); }
  .person-stat + .person-stat {
    border-left: 0;
    border-top: 1px solid var(--ql-border);
  }
}
@media (max-width: 600px) {
  .person-number { font-size: 36px; }
}

@media (prefers-reduced-motion: reduce) {
  .split-fill, .donut-seg, .vcol-fill, .stack-seg { transition: none; }
  .skeleton { animation: none; }
}
</style>
