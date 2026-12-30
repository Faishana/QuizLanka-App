<template>
  <div class="content-overview" :class="{ 'co-dark': $vuetify.theme.dark }">
    <div class="co-header">
      <div>
        <h1>Content Overview</h1>
        <p>Track questions, past papers, imports and content coverage across QuizLanka AI.</p>
      </div>
      <v-btn outlined class="co-refresh" :loading="loading" @click="refresh">
        <v-icon left size="18">
          mdi-refresh
        </v-icon> Refresh
      </v-btn>
    </div>

    <v-alert v-if="error" type="error" text dense class="mb-5">
      {{ error }}
      <v-btn small text color="error" :disabled="loading" @click="refresh">
        Retry
      </v-btn>
    </v-alert>

    <v-card flat class="co-panel co-filter">
      <div class="co-panel-heading">
        <div class="co-heading-main">
          <span class="co-icon teal"><v-icon size="20">mdi-filter-variant</v-icon></span>
          <div>
            <h2>Filters</h2>
            <p>Apply filters to all content statistics on this page.</p>
          </div>
        </div>
        <v-chip v-if="activeFilterCount" small color="cyan lighten-5" text-color="cyan darken-4">
          {{ activeFilterCount }} active
        </v-chip>
      </div>
      <div class="co-filter-grid">
        <v-select
          v-model="filters.category"
          :items="categories"
          label="Exam category"
          outlined
          dense
          clearable
          hide-details
          @change="changeCategory"
        />
        <v-select
          v-model="filters.content_type"
          :items="contentTypes"
          label="Content type"
          outlined
          dense
          clearable
          hide-details
          @change="changeContentType"
        />
        <v-select
          v-if="filters.category === 'government'"
          v-model="filters.government_exam_id"
          :items="examOptions"
          label="Government exam"
          outlined
          dense
          clearable
          hide-details
          @change="filters.government_exam_subject_id = null"
        />
        <v-select
          v-else-if="filters.category !== 'unclassified'"
          v-model="filters.grade_id"
          :items="gradeOptions"
          label="Grade"
          outlined
          dense
          clearable
          hide-details
          @change="filters.subject_id = null"
        />
        <v-select
          v-if="filters.category === 'government'"
          v-model="filters.government_exam_subject_id"
          :items="governmentSubjectOptions"
          label="Exam subject"
          outlined
          dense
          clearable
          hide-details
        />
        <v-select
          v-else-if="filters.category !== 'unclassified'"
          v-model="filters.subject_id"
          :items="schoolSubjectOptions"
          label="Subject"
          outlined
          dense
          clearable
          hide-details
        />
        <v-select
          v-model="filters.source"
          :items="sourceOptions"
          label="Recorded source"
          outlined
          dense
          clearable
          hide-details
        />
        <v-select
          v-model="filters.medium"
          :items="mediums"
          label="Medium"
          outlined
          dense
          clearable
          hide-details
        />
        <v-select
          v-model="filters.uploaded_by"
          :items="uploaderOptions"
          label="Uploaded by"
          outlined
          dense
          clearable
          hide-details
        />
        <v-select
          v-model="filters.review_status"
          :items="reviewOptions"
          :disabled="filters.content_type === 'past_paper'"
          label="Review status"
          outlined
          dense
          clearable
          hide-details
        />
      </div>

      <v-expand-transition>
        <div v-if="advanced" class="co-filter-grid co-advanced">
          <v-select
            v-if="filters.category !== 'government'"
            v-model="filters.grade_category"
            :items="gradeCategories"
            label="Academic category"
            outlined
            dense
            clearable
            hide-details
          />
          <v-select
            v-if="filters.category !== 'government'"
            v-model="filters.al_stream"
            :items="streams"
            label="A/L stream"
            outlined
            dense
            clearable
            hide-details
          />
          <v-select
            v-model="filters.difficulty"
            :items="difficulties"
            label="Difficulty"
            outlined
            dense
            clearable
            hide-details
          />
          <v-select
            v-model="filters.status"
            :items="publicationOptions"
            :disabled="filters.content_type === 'past_paper'"
            label="Publication status"
            outlined
            dense
            clearable
            hide-details
          />
          <v-select
            v-model="filters.ai_generated"
            :items="aiOptions"
            :disabled="filters.content_type === 'past_paper'"
            label="AI generated"
            outlined
            dense
            clearable
            hide-details
          />
          <v-text-field
            v-model="filters.year"
            type="number"
            min="1900"
            max="2100"
            label="Paper year"
            outlined
            dense
            clearable
            hide-details
          />
          <v-text-field
            v-model="filters.date_from"
            type="date"
            label="Created from"
            outlined
            dense
            clearable
            hide-details
          />
          <v-text-field
            v-model="filters.date_to"
            type="date"
            label="Created to"
            outlined
            dense
            clearable
            hide-details
          />
          <v-text-field
            v-model="filters.gap_target"
            type="number"
            min="1"
            max="100000"
            label="Question target per subject"
            outlined
            dense
            hide-details
          />
        </div>
      </v-expand-transition>

      <div class="co-filter-actions">
        <v-btn text small class="co-advanced-btn" @click="advanced = !advanced">
          <v-icon left size="17">
            mdi-tune-variant
          </v-icon>
          {{ advanced ? 'Fewer filters' : 'Advanced filters' }}
          <v-icon right size="17">
            {{ advanced ? 'mdi-chevron-up' : 'mdi-chevron-down' }}
          </v-icon>
        </v-btn>
        <div class="co-actions-right">
          <span v-if="filtersDirty" class="co-unsaved">Unapplied changes</span>
          <v-btn text :disabled="loading" @click="resetFilters">
            Reset
          </v-btn>
          <v-btn depressed class="co-primary-btn" :loading="loading" @click="applyFilters">
            <v-icon left size="18">
              mdi-filter-check-outline
            </v-icon> Apply filters
          </v-btn>
        </div>
      </div>
    </v-card>

    <div v-if="loading && !loaded" class="co-loading">
      <v-progress-circular indeterminate color="cyan" size="42" /><p>Loading content statistics…</p>
    </div>
    <template v-if="loaded">
      <v-progress-linear v-if="loading" indeterminate color="cyan" rounded class="mb-3" />

      <section class="co-summary-grid">
        <v-card v-for="tile in tiles" :key="tile.key" flat class="co-panel co-tile">
          <div class="co-tile-top">
            <span class="co-icon" :class="tile.tone"><v-icon size="23">{{ tile.icon }}</v-icon></span>
            <span class="co-tile-label">{{ tile.label }}</span>
          </div>
          <div class="co-tile-number">
            {{ format(summary[tile.key]) }}
          </div>
          <div class="co-tile-detail">
            {{ tile.detail }}
          </div>
        </v-card>
      </section>

      <div v-if="Number(summary.unclassified_questions) > 0" class="co-warning">
        <v-icon color="amber darken-2" size="20">
          mdi-alert-circle-outline
        </v-icon>
        <div><strong>{{ format(summary.unclassified_questions) }} unclassified questions</strong> — these records do not have a recognized school or government exam scope.</div>
        <v-btn small text color="amber darken-3" :disabled="loading" @click="showUnclassified">
          View statistics
        </v-btn>
      </div>

      <div class="co-two-col">
        <v-card flat class="co-panel co-insight">
          <div class="co-panel-heading">
            <div class="co-heading-main">
              <span class="co-icon blue"><v-icon size="20">mdi-chart-donut</v-icon></span><div><h2>Exam distribution</h2><p>Unique question records by category</p></div>
            </div>
          </div>
          <div class="co-donut-layout">
            <div class="co-donut" :style="{ background: donutBackground }">
              <div class="co-donut-inner">
                <strong>{{ format(summary.total_questions) }}</strong><span>Total questions</span>
              </div>
            </div>
            <div class="co-legend">
              <div v-for="item in categoryDistribution" :key="item.label" class="co-legend-row">
                <span class="co-dot" :style="{ backgroundColor: item.color }" />
                <div><span>{{ item.label }}</span><small>{{ percent(item.value, summary.total_questions) }}%</small></div>
                <strong>{{ format(item.value) }}</strong>
              </div>
            </div>
          </div>
        </v-card>

        <v-card flat class="co-panel co-insight">
          <div class="co-panel-heading">
            <div class="co-heading-main">
              <span class="co-icon green"><v-icon size="20">mdi-check-decagram-outline</v-icon></span><div><h2>Question readiness</h2><p>Review status of question bank records</p></div>
            </div>
          </div>
          <div class="co-readiness-number">
            <strong>{{ percent(summary.available_question_bank_questions, summary.question_bank_questions) }}%</strong><span>Available for practice by content status</span>
          </div>
          <div class="co-stacked" role="img" aria-label="Question review status distribution">
            <div v-for="item in reviewDistribution" :key="item.label" :style="{ background: item.color, width: percent(item.value, summary.question_bank_questions) + '%' }" />
          </div>
          <div class="co-legend co-review-legend">
            <div v-for="item in reviewDistribution" :key="item.label" class="co-legend-row">
              <span class="co-dot" :style="{ background: item.color }" /><span>{{ item.label }}</span><strong>{{ format(item.value) }}</strong>
            </div>
          </div>
        </v-card>
      </div>

      <div class="co-two-col">
        <v-card flat class="co-panel co-insight">
          <div class="co-panel-heading">
            <div class="co-heading-main">
              <span class="co-icon purple"><v-icon size="20">mdi-source-branch</v-icon></span><div><h2>Question sources</h2><p>Recorded source values in the question bank</p></div>
            </div>
          </div>
          <div v-if="!questionSources.length" class="co-empty">
            No matching questions
          </div>
          <div v-for="row in questionSources" :key="row.source_key" class="co-bar-row">
            <div class="co-bar-label">
              <span>{{ sourceLabel(row.source_key) }}</span><strong>{{ format(row.total_questions) }}</strong>
            </div>
            <div class="co-bar-track">
              <div :style="{ width: percent(row.total_questions, summary.question_bank_questions) + '%', background: sourceColor(row.source_key) }" />
            </div>
            <small>{{ format(row.available_questions) }} available</small>
          </div>
          <div class="co-note mt-3">
            Excel or ZIP questions stored as manual are included in the recorded manual source. Import batches are listed separately below.
          </div>
        </v-card>

        <v-card flat class="co-panel co-insight">
          <div class="co-panel-heading">
            <div class="co-heading-main">
              <span class="co-icon amber"><v-icon size="20">mdi-file-document-multiple-outline</v-icon></span><div><h2>Past paper sources</h2><p>{{ format(summary.past_papers) }} papers containing matching questions</p></div>
            </div>
          </div>
          <div v-if="!paperSources.length" class="co-empty">
            No matching past papers
          </div>
          <div v-for="row in paperSources" :key="row.source_key" class="co-bar-row">
            <div class="co-bar-label">
              <span>{{ sourceLabel(row.source_key) }}</span><strong>{{ format(row.past_paper_questions) }}</strong>
            </div>
            <div class="co-bar-track">
              <div :style="{ width: percent(row.past_paper_questions, summary.past_paper_questions) + '%', background: sourceColor(row.source_key) }" />
            </div>
            <small>{{ format(row.past_papers) }} papers</small>
          </div>
        </v-card>
      </div>

      <v-card flat class="co-panel co-table-panel">
        <div class="co-panel-heading co-table-heading">
          <div class="co-heading-main">
            <span class="co-icon blue"><v-icon size="20">mdi-school-outline</v-icon></span><div><h2>Content coverage</h2><p>Questions and papers by grade, exam and subject.</p></div>
          </div>
          <v-btn-toggle v-model="coverageTab" mandatory dense class="co-toggle">
            <v-btn small value="school">
              School
            </v-btn>
            <v-btn small value="government">
              Government
            </v-btn>
          </v-btn-toggle>
        </div>
        <div v-if="coverageTab === 'government'" class="co-note co-table-note">
          Shared subjects may appear under several assigned exams. Exam rows should not be summed as unique questions.
        </div>
        <v-data-table
          :headers="coverageHeaders"
          :items="coverageRows"
          item-key="_key"
          :items-per-page="10"
          :footer-props="footerProps"
          sort-by="total_questions"
          :sort-desc="true"
          no-data-text="No matching content"
          class="co-table"
        >
          <template v-slot:item.total_questions="{ item }">
            <strong>{{ format(item.total_questions) }}</strong>
          </template>
          <template v-slot:item.available_questions="{ item }">
            <v-chip small :color="Number(item.available_questions) > 0 ? 'green lighten-5' : 'grey lighten-3'" :text-color="Number(item.available_questions) > 0 ? 'green darken-3' : 'grey darken-2'">
              {{ format(item.available_questions) }}
            </v-chip>
          </template>
          <template v-slot:item.action="{ item }">
            <v-btn icon small :disabled="loading" aria-label="Filter to subject" @click="drillCoverage(item)">
              <v-icon size="20">
                mdi-arrow-right
              </v-icon>
            </v-btn>
          </template>
        </v-data-table>
      </v-card>

      <section class="co-two-col">
        <v-card flat class="co-panel co-insight">
          <div class="co-panel-heading">
            <div class="co-heading-main">
              <span class="co-icon teal"><v-icon size="20">mdi-translate</v-icon></span><div><h2>Language coverage</h2><p>Question bank and past paper questions by medium</p></div>
            </div>
          </div>
          <div v-if="!mediumRows.length" class="co-empty">
            No matching content
          </div>
          <div v-for="row in mediumRows" :key="row.medium || 'unknown'" class="co-bar-row">
            <div class="co-bar-label">
              <span>{{ mediumLabel(row.medium) }}</span><strong>{{ format(row.total_questions) }}</strong>
            </div>
            <div class="co-bar-track co-multi-bar">
              <div :style="{ width: percent(row.question_bank_questions, summary.total_questions) + '%', background: '#0891b2' }" /><div :style="{ width: percent(row.past_paper_questions, summary.total_questions) + '%', background: '#8b5cf6' }" />
            </div>
            <small>{{ format(row.question_bank_questions) }} bank · {{ format(row.past_paper_questions) }} past paper</small>
          </div>
        </v-card>

        <v-card flat class="co-panel co-insight">
          <div class="co-panel-heading">
            <div class="co-heading-main">
              <span class="co-icon amber"><v-icon size="20">mdi-calendar-outline</v-icon></span><div><h2>Past papers by year</h2><p>Number of papers and questions</p></div>
            </div>
          </div>
          <div v-if="!yearRows.length" class="co-empty">
            No matching past papers
          </div>
          <div v-else class="co-year-list">
            <div v-for="row in yearRows" :key="row.year || 'unknown'" class="co-year-row">
              <span>{{ row.year || 'Unknown' }}</span><div class="co-bar-track">
                <div :style="{ width: percent(row.past_paper_questions, maxYearQuestions) + '%', background: '#8b5cf6' }" />
              </div>
              <strong>{{ format(row.past_paper_questions) }}</strong><small>{{ format(row.past_papers) }} papers</small>
            </div>
          </div>
        </v-card>
      </section>

      <v-card flat class="co-panel co-import-panel">
        <div class="co-panel-heading">
          <div class="co-heading-main">
            <span class="co-icon purple"><v-icon size="20">mdi-tray-arrow-up</v-icon></span><div><h2>Import batches</h2><p>{{ batchScope === 'all_batches' ? 'All recorded import history, including unfinished batches.' : 'Batches linked to matching quizzes or papers.' }}</p></div>
          </div>
        </div>
        <div class="co-import-grid">
          <div v-for="row in batchCards" :key="row.key" class="co-import-card">
            <div class="co-import-title">
              <span class="co-icon" :class="row.tone"><v-icon size="21">{{ row.icon }}</v-icon></span><span>{{ row.label }}</span>
            </div>
            <strong class="co-import-count">{{ format(row.total) }}</strong><span class="co-muted">batches</span>
            <div v-if="!row.statuses.length" class="co-note mt-3">
              No status breakdown
            </div>
            <div v-for="status in row.statuses" :key="status.status" class="co-batch-status">
              <span class="co-dot" :style="{ background: statusColor(status.status) }" /><span>{{ pretty(status.status) }}</span><strong>{{ format(status.total) }}</strong>
            </div>
          </div>
        </div>
        <p class="co-note mt-3 mb-0">
          Batches are workflow records, not question totals. Legacy and current Excel histories are separate to avoid double counting.
        </p>
      </v-card>

      <v-card flat class="co-panel co-table-panel">
        <div class="co-panel-heading">
          <div class="co-heading-main">
            <span class="co-icon green"><v-icon size="20">mdi-account-group-outline</v-icon></span><div><h2>Staff contributions</h2><p>Attribution of matching question and past paper records.</p></div>
          </div>
        </div>
        <v-data-table
          :headers="staffHeaders"
          :items="staffRows"
          item-key="_key"
          :items-per-page="8"
          :footer-props="footerProps"
          sort-by="total_questions"
          :sort-desc="true"
          no-data-text="No matching contributions"
          class="co-table"
        >
          <template v-slot:item.uploader_name="{ item }">
            <div class="co-person">
              <span class="co-avatar">{{ (item.uploader_name || '?').charAt(0).toUpperCase() }}</span><strong>{{ item.uploader_name || 'Unattributed' }}</strong>
            </div>
          </template>
          <template v-slot:item.total_questions="{ item }">
            <strong>{{ format(item.total_questions) }}</strong>
          </template>
          <template v-slot:item.action="{ item }">
            <v-btn
              v-if="item.uploader_id"
              icon
              small
              :disabled="loading"
              aria-label="Filter by uploader"
              @click="drillUploader(item)"
            >
              <v-icon>mdi-arrow-right</v-icon>
            </v-btn>
          </template>
        </v-data-table>
      </v-card>

      <v-card flat class="co-panel co-table-panel">
        <div class="co-panel-heading co-table-heading">
          <div class="co-heading-main">
            <span class="co-icon amber"><v-icon size="20">mdi-chart-box-outline</v-icon></span><div><h2>Content gaps</h2><p>Available bank questions against a target of {{ format(gapData.target || 500) }} per subject.</p></div>
          </div><v-btn-toggle v-model="gapTab" mandatory dense class="co-toggle">
            <v-btn small value="school">
              School
            </v-btn><v-btn small value="government">
              Government
            </v-btn>
          </v-btn-toggle>
        </div>
        <div class="co-note co-table-note">
          Only existing subject combinations are included. Completely empty subjects are not yet returned by the API.
        </div>
        <v-data-table
          :headers="gapHeaders"
          :items="gapRows"
          item-key="_key"
          :items-per-page="5"
          :footer-props="footerProps"
          sort-by="remaining_questions"
          :sort-desc="true"
          no-data-text="No gaps in matching coverage"
          class="co-table"
        >
          <template v-slot:item.available_questions="{ item }">
            <div class="co-gap-cell">
              <span>{{ format(item.available_questions) }} / {{ format(item.target) }}</span><v-progress-linear :value="percent(item.available_questions, item.target)" height="6" rounded color="cyan darken-2" background-color="grey lighten-2" />
            </div>
          </template>
          <template v-slot:item.remaining_questions="{ item }">
            <v-chip small color="orange lighten-5" text-color="orange darken-4">
              {{ format(item.remaining_questions) }}
            </v-chip>
          </template>
        </v-data-table>
      </v-card>

      <v-card flat class="co-panel co-table-panel">
        <div class="co-panel-heading">
          <div class="co-heading-main">
            <span class="co-icon blue"><v-icon size="20">mdi-history</v-icon></span><div><h2>Recent content activity</h2><p>Latest matching question, quiz, material and paper records.</p></div>
          </div>
        </div>
        <v-data-table
          :headers="activityHeaders"
          :items="activityRows"
          item-key="_key"
          :items-per-page="5"
          :footer-props="footerProps"
          sort-by="latest_content_at"
          :sort-desc="true"
          no-data-text="No matching activity"
          class="co-table"
        >
          <template v-slot:item.parent_title="{ item }">
            <div class="co-activity-title">
              <strong>{{ item.parent_title || 'Untitled' }}</strong><small>{{ pretty(item.parent_type) }}</small>
            </div>
          </template>
          <template v-slot:item.source_key="{ item }">
            <span>{{ sourceLabel(item.source_key) }}</span>
          </template>
          <template v-slot:item.uploader_name="{ item }">
            {{ item.uploader_name || 'Unattributed' }}
          </template>
          <template v-slot:item.latest_content_at="{ item }">
            {{ item.latest_content_at || '—' }}
          </template>
        </v-data-table>
      </v-card>

      <details class="co-counting-notes">
        <summary>How these statistics are calculated</summary>
        <ul>
          <li v-for="note in overview.counting_notes || []" :key="note">
            {{ note }}
          </li>
        </ul>
      </details>
    </template>
  </div>
</template>

<script>
const emptyFilters = () => ({
  category: null,
  content_type: null,
  grade_category: null,
  grade_id: null,
  subject_id: null,
  government_exam_id: null,
  government_exam_subject_id: null,
  al_stream: null,
  medium: null,
  source: null,
  uploaded_by: null,
  review_status: null,
  status: null,
  difficulty: null,
  ai_generated: null,
  year: null,
  date_from: null,
  date_to: null,
  gap_target: 500
})

const item = (text, value) => ({ text, value })
const asArray = value => Array.isArray(value) ? value : []
const options = (rows, key, label) => {
  const map = new Map()
  rows.forEach((row) => {
    if (row[key] !== null && row[key] !== undefined && !map.has(row[key])) {
      map.set(row[key], row[label] || String(row[key]))
    }
  })
  return Array.from(map, ([value, text]) => ({ value, text })).sort((a, b) => String(a.text).localeCompare(String(b.text), undefined, { numeric: true }))
}
const numberHeader = (text, value) => ({ text, value, align: 'end' })
const countHeaders = [
  numberHeader('Bank questions', 'question_bank_questions'),
  numberHeader('Paper questions', 'past_paper_questions'),
  numberHeader('Total questions', 'total_questions'),
  numberHeader('Available bank', 'available_questions'),
  numberHeader('Quizzes', 'manual_quizzes'),
  numberHeader('Papers', 'past_papers')
]

export default {
  middleware: 'auth',

  data () {
    return {
      overview: {},
      inventory: {},
      filters: emptyFilters(),
      applied: {},
      loading: false,
      loaded: false,
      error: '',
      advanced: false,
      requestId: 0,
      coverageTab: 'school',
      gapTab: 'school',
      footerProps: { 'items-per-page-options': [5, 10, 20, 50] },
      categories: [item('School exams', 'school'), item('Government exams', 'government'), item('Unclassified', 'unclassified')],
      contentTypes: [item('Question bank', 'question'), item('Past papers', 'past_paper')],
      gradeCategories: [item('Scholarship', 'scholarship'), item('O/L', 'ol'), item('A/L', 'al')],
      mediums: [item('Sinhala', 'si'), item('English', 'en'), item('Tamil', 'ta')],
      streams: [item('Biology', 'bio'), item('Mathematics', 'maths'), item('Technology', 'technology'), item('Arts', 'arts'), item('Commerce', 'commerce')],
      reviewOptions: [item('Approved', 'approved'), item('Pending review', 'pending_review'), item('Rejected', 'rejected')],
      publicationOptions: [item('Published', 'published'), item('Draft', 'draft'), item('Archived', 'archived')],
      difficulties: [item('Easy', 'easy'), item('Medium', 'medium'), item('Hard', 'hard')],
      aiOptions: [item('AI generated', 1), item('Not AI generated', 0)],
      tiles: [
        { key: 'total_questions', label: 'Total questions', icon: 'mdi-database-outline', tone: 'teal', detail: 'Bank + past paper records' },
        { key: 'question_bank_questions', label: 'Question bank', icon: 'mdi-help-box-outline', tone: 'blue', detail: 'All recorded bank questions' },
        { key: 'past_paper_questions', label: 'Past paper questions', icon: 'mdi-file-document-outline', tone: 'purple', detail: 'Questions inside past papers' },
        { key: 'available_question_bank_questions', label: 'Available questions', icon: 'mdi-check-circle-outline', tone: 'green', detail: 'Approved, published bank questions' },
        { key: 'manual_quizzes', label: 'Manual quizzes', icon: 'mdi-clipboard-list-outline', tone: 'blue', detail: 'Quizzes with matching questions' },
        { key: 'past_papers', label: 'Past papers', icon: 'mdi-file-document-multiple-outline', tone: 'amber', detail: 'Papers with matching questions' },
        { key: 'ai_generated_questions', label: 'AI-generated questions', icon: 'mdi-creation', tone: 'purple', detail: 'AI generation flag' },
        { key: 'pending_review_questions', label: 'Pending review', icon: 'mdi-clock-alert-outline', tone: 'amber', detail: 'Bank questions awaiting review' }
      ],
      staffHeaders: [{ text: 'Uploader', value: 'uploader_name' }, ...countHeaders, { text: '', value: 'action', sortable: false, align: 'end' }],
      activityHeaders: [{ text: 'Content', value: 'parent_title' }, { text: 'Source', value: 'source_key' }, { text: 'Uploader', value: 'uploader_name' }, numberHeader('Questions', 'total_questions'), { text: 'Latest content', value: 'latest_content_at' }]
    }
  },

  computed: {
    summary () { return this.overview.summary || {} },
    questionSources () { return asArray(this.overview.question_sources) },
    paperSources () { return asArray(this.overview.past_paper_sources) },
    mediumRows () { return asArray(this.overview.medium_breakdown) },
    yearRows () { return asArray((this.overview.past_paper_statistics || {}).by_year).slice().sort((a, b) => Number(b.year) - Number(a.year)) },
    maxYearQuestions () { return Math.max(1, ...this.yearRows.map(row => Number(row.past_paper_questions) || 0)) },
    inventorySchool () { return asArray(this.inventory.school_content) },
    inventoryGovernment () { return asArray(this.inventory.government_content) },
    gradeOptions () { return options(this.inventorySchool, 'grade_id', 'grade_name') },
    schoolSubjectOptions () { return options(this.inventorySchool.filter(row => !this.filters.grade_id || row.grade_id === this.filters.grade_id), 'subject_id', 'subject_name') },
    examOptions () { return options(this.inventoryGovernment, 'government_exam_id', 'exam_name') },
    governmentSubjectOptions () { return options(this.inventoryGovernment.filter(row => !this.filters.government_exam_id || row.government_exam_id === this.filters.government_exam_id), 'government_exam_subject_id', 'subject_name') },
    uploaderOptions () { return options(asArray(this.inventory.staff_contributions), 'uploader_id', 'uploader_name') },
    sourceOptions () {
      const items = [...asArray(this.inventory.question_sources), ...asArray(this.inventory.past_paper_sources)]
      return items.filter(row => !this.filters.content_type || row.content_type === this.filters.content_type).map(row => item(this.sourceLabel(row.source_key), row.source_key))
    },
    activeFilterCount () { return Object.keys(this.applied).length },
    filtersDirty () { return JSON.stringify(this.cleanFilters()) !== JSON.stringify(this.applied) },
    categoryDistribution () {
      return [
        { label: 'School exams', value: Number(this.summary.school_questions) || 0, color: '#0891b2' },
        { label: 'Government exams', value: Number(this.summary.government_questions) || 0, color: '#8b5cf6' },
        { label: 'Unclassified', value: Number(this.summary.unclassified_questions) || 0, color: '#f59e0b' }
      ]
    },
    donutBackground () {
      const total = Number(this.summary.total_questions) || 0
      if (!total) { return 'var(--co-track)' }
      let start = 0
      return 'conic-gradient(' + this.categoryDistribution.map((row) => {
        const end = start + (row.value / total * 100)
        const stop = row.color + ' ' + start + '% ' + end + '%'
        start = end
        return stop
      }).join(', ') + ')'
    },
    reviewDistribution () {
      const approved = Number(this.summary.approved_questions) || 0
      const pending = Number(this.summary.pending_review_questions) || 0
      const rejected = Number(this.summary.rejected_questions) || 0
      const other = Math.max(0, Number(this.summary.question_bank_questions || 0) - approved - pending - rejected)
      const result = [
        { label: 'Approved', value: approved, color: '#10b981' },
        { label: 'Pending review', value: pending, color: '#f59e0b' },
        { label: 'Rejected', value: rejected, color: '#ef4444' }
      ]
      if (other) { result.push({ label: 'Other', value: other, color: '#94a3b8' }) }
      return result
    },
    coverageRows () {
      const rows = this.coverageTab === 'school' ? this.overview.school_content : this.overview.government_content
      return this.keyRows(rows, this.coverageTab)
    },
    coverageHeaders () {
      return [{ text: this.coverageTab === 'school' ? 'Grade' : 'Exam', value: this.coverageTab === 'school' ? 'grade_name' : 'exam_name' }, { text: 'Subject', value: 'subject_name' }, ...countHeaders, { text: '', value: 'action', sortable: false, align: 'end' }]
    },
    staffRows () { return asArray(this.overview.staff_contributions).map((row, i) => ({ ...row, _key: row.uploader_id === null ? 'unknown-' + i : String(row.uploader_id) })) },
    activityRows () { return asArray(this.overview.recent_activity).map((row, i) => ({ ...row, _key: [row.parent_type, row.parent_id, row.source_key, row.uploader_id, i].join(':') })) },
    gapData () { return this.overview.content_gaps || {} },
    gapRows () { return this.keyRows(this.gapData[this.gapTab], this.gapTab) },
    gapHeaders () {
      return [{ text: this.gapTab === 'school' ? 'Grade' : 'Exam', value: this.gapTab === 'school' ? 'grade_name' : 'exam_name' }, { text: 'Subject', value: 'subject_name' }, { text: 'Target progress', value: 'available_questions', width: 205 }, numberHeader('Questions needed', 'remaining_questions')]
    },
    batchScope () { return (this.overview.import_batches || {}).scope || 'all_batches' },
    batchCards () {
      const imports = this.overview.import_batches || {}
      return [
        { key: 'excel', label: 'Excel question imports', icon: 'mdi-file-excel-outline', tone: 'green' },
        { key: 'question_zip', label: 'Question ZIP imports', icon: 'mdi-folder-zip-outline', tone: 'blue' },
        { key: 'past_paper_zip', label: 'Past paper ZIP imports', icon: 'mdi-folder-zip-outline', tone: 'purple' },
        { key: 'legacy_excel', label: 'Legacy Excel imports', icon: 'mdi-history', tone: 'amber' }
      ].map(row => ({ ...row, total: (imports[row.key] || {}).total_batches || 0, statuses: asArray((imports[row.key] || {}).by_status) }))
    }
  },

  mounted () { this.loadOverview({}) },
  beforeDestroy () { this.requestId++ },

  methods: {
    cleanFilters () {
      const result = {}
      Object.keys(this.filters).forEach((key) => {
        const value = this.filters[key]
        if (value === null || value === undefined || value === '') { return }
        if (key === 'gap_target' && Number(value) === 500) { return }
        result[key] = ['year', 'gap_target'].includes(key) ? Number(value) : value
      })
      return result
    },
    async loadOverview (params) {
      const id = ++this.requestId
      this.loading = true
      this.error = ''
      try {
        const response = await this.$axios.get('/admin/content-overview', { params })
        if (id !== this.requestId) { return }
        const data = response.data
        if (!data || !data.summary) { throw new Error('Invalid content overview response.') }
        this.overview = data
        this.applied = { ...params }
        if (!Object.keys(params).length) { this.inventory = data }
        this.loaded = true
      } catch (error) {
        if (id !== this.requestId) { return }
        this.error = (error.response && error.response.data && error.response.data.message) || error.message || 'Unable to load content overview.'
      } finally {
        if (id === this.requestId) { this.loading = false }
      }
    },
    applyFilters () {
      if (this.filters.date_from && this.filters.date_to && this.filters.date_from > this.filters.date_to) {
        this.error = 'The end date must be on or after the start date.'
        return
      }
      const year = this.filters.year
      const target = Number(this.filters.gap_target)
      if (year !== null && year !== '' && (!Number.isInteger(Number(year)) || Number(year) < 1900 || Number(year) > 2100)) {
        this.error = 'Enter a paper year between 1900 and 2100.'
        return
      }
      if (!Number.isInteger(target) || target < 1 || target > 100000) {
        this.error = 'Enter a question target between 1 and 100,000.'
        return
      }
      if (this.filters.category === 'government' || this.filters.category === 'school') {
        this.coverageTab = this.filters.category
        this.gapTab = this.filters.category
      }
      this.loadOverview(this.cleanFilters())
    },
    refresh () { this.loadOverview({ ...this.applied }) },
    resetFilters () {
      this.filters = emptyFilters()
      this.coverageTab = 'school'
      this.gapTab = 'school'
      this.loadOverview({})
    },
    changeCategory () {
      this.filters.grade_id = null
      this.filters.subject_id = null
      this.filters.government_exam_id = null
      this.filters.government_exam_subject_id = null
      this.filters.grade_category = null
      this.filters.al_stream = null
    },
    changeContentType () {
      this.filters.source = null
      if (this.filters.content_type === 'past_paper') {
        this.filters.review_status = null
        this.filters.status = null
        this.filters.ai_generated = null
      }
    },
    drillCoverage (row) {
      this.filters = { ...emptyFilters(), ...this.applied, category: this.coverageTab }
      this.changeCategory()
      if (this.coverageTab === 'school') {
        this.filters.grade_id = row.grade_id
        this.filters.subject_id = row.subject_id
      } else {
        this.filters.government_exam_id = row.government_exam_id
        this.filters.government_exam_subject_id = row.government_exam_subject_id
      }
      this.applyFilters()
    },
    drillUploader (row) {
      this.filters = { ...emptyFilters(), ...this.applied, uploaded_by: row.uploader_id }
      this.applyFilters()
    },
    showUnclassified () {
      this.filters = { ...emptyFilters(), ...this.applied, category: 'unclassified' }
      this.changeCategory()
      this.applyFilters()
    },
    format (value) { return (Number(value) || 0).toLocaleString('en-US') },
    percent (value, total) { return Number(total) > 0 ? Math.min(100, Math.max(0, Math.round(Number(value || 0) / Number(total) * 1000) / 10)) : 0 },
    pretty (value) { return String(value || 'Unknown').replace(/[_-]/g, ' ').replace(/\b\w/g, c => c.toUpperCase()) },
    sourceLabel (key) {
      const labels = {
        'question:manual': 'Manual (recorded source)',
        'question:ai_generated': 'AI generated',
        'question:zip_import': 'Question ZIP import',
        'question:excel_import': 'Question Excel import',
        'past_paper:manual': 'Manual past paper',
        'past_paper:zip_import': 'Past paper ZIP import',
        'question:unknown': 'Question source unknown',
        'past_paper:unknown': 'Paper source unknown'
      }
      return labels[key] || this.pretty(String(key || '').replace(':', ' · '))
    },
    sourceColor (key) {
      return String(key).includes('ai_generated') ? '#8b5cf6' : String(key).includes('zip') ? '#2563eb' : String(key).includes('excel') ? '#059669' : '#0891b2'
    },
    mediumLabel (value) { const found = this.mediums.find(row => row.value === value); return found ? found.text : this.pretty(value) },
    statusColor (value) {
      return ['completed', 'confirmed', 'imported'].includes(value) ? '#10b981' : ['failed', 'rejected'].includes(value) ? '#ef4444' : ['review_required', 'previewed', 'pending'].includes(value) ? '#f59e0b' : '#94a3b8'
    },
    keyRows (rows, type) {
      return asArray(rows).map((row, i) => ({ ...row, _key: [type, row.grade_id || row.government_exam_id, row.subject_id || row.government_exam_subject_id, i].join(':') }))
    }
  }
}
</script>

<style scoped>
.content-overview {
  --co-bg: #ffffff;
  --co-text: #18283d;
  --co-muted: #66788e;
  --co-border: #e5eaf1;
  --co-track: #eaf0f5;
  --co-soft: #f7f9fc;
  color: var(--co-text);
  padding-bottom: 32px;
}
.content-overview.co-dark {
  --co-bg: #16243a;
  --co-text: #e6edf6;
  --co-muted: #9bacc2;
  --co-border: #2b3c53;
  --co-track: #2c3d54;
  --co-soft: #192b43;
}
.co-header, .co-panel-heading, .co-heading-main, .co-filter-actions, .co-actions-right, .co-tile-top, .co-bar-label, .co-legend-row, .co-import-title, .co-batch-status, .co-person { display: flex; align-items: center; }
.co-header { justify-content: space-between; gap: 16px; margin-bottom: 22px; }
.co-header h1 { margin: 0; color: var(--co-text); font-size: 29px; font-weight: 800; letter-spacing: -.7px; }
.co-header p, .co-panel-heading p { color: var(--co-muted); margin: 4px 0 0; font-size: 13px; line-height: 1.55; }
.co-refresh { color: var(--co-text) !important; border-color: var(--co-border) !important; border-radius: 9px; }
.co-panel { background: var(--co-bg) !important; border: 1px solid var(--co-border) !important; border-radius: 15px !important; color: var(--co-text) !important; }
.co-filter { margin-bottom: 20px; padding: 19px 20px 14px; }
.co-panel-heading { justify-content: space-between; gap: 14px; margin-bottom: 18px; }
.co-heading-main { gap: 12px; min-width: 0; }
.co-panel-heading h2 { font-size: 16px; font-weight: 800; color: var(--co-text); line-height: 1.3; margin: 0; }
.co-icon { display: inline-flex; flex-shrink: 0; align-items: center; justify-content: center; width: 42px; height: 42px; border-radius: 12px; }
.co-icon.teal { background: #e5f7fa; color: #0e7490; }
.co-icon.blue { background: #e8f0ff; color: #2563eb; }
.co-icon.purple { background: #f0eaff; color: #7c3aed; }
.co-icon.green { background: #e4f8ef; color: #059669; }
.co-icon.amber { background: #fff3df; color: #b45309; }
.co-icon .v-icon { color: inherit !important; }
.co-filter-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 13px; }
.co-advanced { margin-top: 13px; }
.co-filter-actions { justify-content: space-between; gap: 12px; margin-top: 13px; }
.co-actions-right { gap: 9px; }
.co-advanced-btn { color: #0891b2 !important; }
.co-primary-btn { background: #087e9a !important; color: white !important; border-radius: 9px !important; padding: 0 17px !important; }
.co-unsaved { font-size: 11px; color: #b45309; }
.co-loading { display: flex; align-items: center; justify-content: center; flex-direction: column; padding: 60px; gap: 14px; color: var(--co-muted); }
.co-summary-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 14px; margin-bottom: 18px; }
.co-tile { padding: 17px; min-height: 138px; }
.co-tile-top { gap: 10px; }
.co-tile-label { color: var(--co-muted); font-size: 13px; font-weight: 700; line-height: 1.3; }
.co-tile-number { font-weight: 800; font-size: 30px; letter-spacing: -.8px; line-height: 1.2; margin-top: 11px; color: var(--co-text); font-variant-numeric: tabular-nums; }
.co-tile-detail { font-size: 11px; margin-top: 4px; color: var(--co-muted); }
.co-warning { display: flex; gap: 10px; align-items: center; padding: 10px 13px; border: 1px solid #edc77d; border-radius: 10px; background: rgba(245, 158, 11, .08); font-size: 13px; margin-bottom: 18px; }
.co-warning > div { flex: 1; }
.co-two-col { display: grid; grid-template-columns: repeat(2, minmax(0, 1fr)); gap: 16px; margin-bottom: 16px; }
.co-insight { padding: 20px; min-width: 0; }
.co-donut-layout { display: flex; align-items: center; justify-content: space-between; gap: 22px; }
.co-donut { width: 146px; height: 146px; border-radius: 50%; flex-shrink: 0; display: grid; place-items: center; }
.co-donut-inner { width: 112px; height: 112px; border-radius: 50%; background: var(--co-bg); display: flex; align-items: center; justify-content: center; flex-direction: column; }
.co-donut-inner strong { font-size: 24px; letter-spacing: -.6px; }
.co-donut-inner span { font-size: 10px; color: var(--co-muted); }
.co-legend { flex: 1; display: flex; flex-direction: column; gap: 13px; }
.co-legend-row { gap: 9px; font-size: 12px; color: var(--co-muted); }
.co-legend-row > div { flex: 1; display: flex; flex-direction: column; }
.co-legend-row strong { margin-left: auto; color: var(--co-text); font-size: 13px; }
.co-legend-row small { font-size: 10px; }
.co-dot { height: 9px; width: 9px; flex-shrink: 0; border-radius: 50%; }
.co-readiness-number { display: flex; align-items: baseline; gap: 10px; flex-wrap: wrap; margin: 1px 0 14px; }
.co-readiness-number strong { font-size: 31px; font-weight: 800; color: #10b981; }
.co-readiness-number span { color: var(--co-muted); font-size: 11px; }
.co-stacked { background: var(--co-track); display: flex; border-radius: 8px; height: 12px; overflow: hidden; margin-bottom: 17px; }
.co-review-legend { gap: 9px; }
.co-bar-row + .co-bar-row { margin-top: 15px; }
.co-bar-label { justify-content: space-between; gap: 10px; font-size: 13px; margin-bottom: 6px; }
.co-bar-label strong { font-variant-numeric: tabular-nums; }
.co-bar-track { height: 8px; overflow: hidden; border-radius: 8px; background: var(--co-track); }
.co-bar-track > div { height: 100%; border-radius: 8px; transition: width .3s ease; }
.co-multi-bar { display: flex; }
.co-multi-bar > div { border-radius: 0; }
.co-bar-row small, .co-muted { font-size: 11px; color: var(--co-muted); }
.co-note { color: var(--co-muted); font-size: 11px; line-height: 1.55; }
.co-empty { padding: 20px 0; color: var(--co-muted); font-size: 13px; }
.co-table-panel { margin-bottom: 16px; overflow: hidden; }
.co-table-panel > .co-panel-heading { padding: 19px 20px 0; margin-bottom: 15px; }
.co-table-note { padding: 0 20px 13px; }
.co-toggle { border: 1px solid var(--co-border); border-radius: 8px !important; flex-shrink: 0; }
.co-toggle .v-btn { color: var(--co-muted); background: var(--co-bg) !important; }
.co-toggle .v-btn--active { color: #0891b2 !important; }
.co-table { background: var(--co-bg) !important; color: var(--co-text) !important; }
.co-table ::v-deep .v-data-table__wrapper > table > thead > tr > th { background: var(--co-soft); color: var(--co-muted); font-size: 11px; font-weight: 800; white-space: nowrap; }
.co-table ::v-deep .v-data-table__wrapper > table > tbody > tr > td { border-color: var(--co-border); font-size: 12px; }
.co-table ::v-deep .v-data-table__wrapper > table > tbody > tr:hover { background: var(--co-soft) !important; }
.co-year-list { max-height: 245px; overflow-y: auto; padding-right: 3px; }
.co-year-row { display: grid; grid-template-columns: 42px minmax(0, 1fr) 40px 55px; align-items: center; gap: 8px; margin-bottom: 11px; font-size: 12px; }
.co-year-row strong { text-align: right; }
.co-year-row small { color: var(--co-muted); font-size: 10px; text-align: right; }
.co-import-panel { padding: 20px; margin-bottom: 16px; }
.co-import-grid { display: grid; grid-template-columns: repeat(4, minmax(0, 1fr)); gap: 12px; }
.co-import-card { border: 1px solid var(--co-border); border-radius: 12px; padding: 13px; background: var(--co-soft); }
.co-import-title { gap: 9px; font-size: 12px; font-weight: 700; line-height: 1.3; }
.co-import-title .co-icon { width: 34px; height: 34px; border-radius: 9px; }
.co-import-count { display: block; font-size: 28px; margin-top: 9px; }
.co-batch-status { gap: 6px; margin-top: 9px; font-size: 11px; color: var(--co-muted); }
.co-batch-status strong { color: var(--co-text); margin-left: auto; }
.co-person { gap: 9px; min-width: 130px; }
.co-avatar { display: grid; place-items: center; width: 30px; height: 30px; flex-shrink: 0; border-radius: 50%; background: #e5f7fa; color: #0e7490; font-weight: 800; }
.co-gap-cell { min-width: 130px; display: flex; flex-direction: column; gap: 5px; padding: 7px 0; }
.co-activity-title { display: flex; flex-direction: column; padding: 7px 0; }
.co-activity-title small { color: var(--co-muted); }
.co-counting-notes { padding: 12px 15px; font-size: 12px; border-radius: 10px; border: 1px solid var(--co-border); color: var(--co-muted); }
.co-counting-notes summary { cursor: pointer; font-weight: 700; }
.co-counting-notes ul { margin-top: 10px; padding-left: 20px; line-height: 1.7; }
@media (max-width: 1150px) {
  .co-filter-grid, .co-summary-grid, .co-import-grid { grid-template-columns: repeat(2, minmax(0, 1fr)); }
}
@media (max-width: 760px) {
  .co-two-col { grid-template-columns: 1fr; }
  .co-header { align-items: flex-start; }
  .co-header h1 { font-size: 24px; }
  .co-header p { font-size: 12px; }
  .co-tile { padding: 13px; min-height: 125px; }
  .co-tile-number { font-size: 25px; }
  .co-filter-actions, .co-table-heading { align-items: flex-start; flex-wrap: wrap; }
  .co-actions-right { margin-left: auto; }
}
@media (max-width: 420px) {
  .co-filter-grid, .co-import-grid { grid-template-columns: 1fr; }
  .co-donut-layout { gap: 12px; }
  .co-donut { width: 118px; height: 118px; }
  .co-donut-inner { width: 90px; height: 90px; }
  .co-donut-inner strong { font-size: 20px; }
  .co-warning { flex-wrap: wrap; }
  .co-unsaved { display: none; }
  .co-summary-grid { gap: 8px; }
  .co-tile-label { font-size: 11px; }
  .co-tile-top { gap: 6px; }
  .co-tile .co-icon { width: 32px; height: 32px; }
}
</style>

<style scoped>
/* Paste at the very end of the component, after the existing <style scoped> */
.content-overview {
  --co-bg: var(--ql-panel, #ffffff);
  --co-text: var(--ql-text, #0f172a);
  --co-muted: var(--ql-muted, #526077);
  --co-border: var(--ql-edge, #e2e8f0);
  --co-soft: var(--ql-inset, #f6f8fb);
  --co-track: #e8eef5;
  --co-accent: var(--ql-accent, #0e7490);
  --co-on-accent: var(--ql-on-accent, #ffffff);
}
.content-overview.co-dark {
  --co-bg: var(--ql-panel, #111827);
  --co-text: var(--ql-text, #f1f5f9);
  --co-muted: var(--ql-muted, #9fb0c7);
  --co-border: var(--ql-edge, #2b3850);
  --co-soft: var(--ql-inset, #0b1220);
  --co-track: #27344a;
  --co-accent: var(--ql-accent, #22d3ee);
  --co-on-accent: var(--ql-on-accent, #06232b);
  color-scheme: dark; /* makes date pickers readable */
}

/* Type and spacing */
.co-panel-heading p, .co-header p { font-size: 13.5px; }
.co-tile-detail, .co-note, .co-bar-row small, .co-muted, .co-batch-status { font-size: 12px; }
.co-donut-inner span, .co-legend-row small, .co-year-row small, .co-readiness-number span { font-size: 11.5px; }
.co-tile { display: flex; flex-direction: column; }
.co-tile-number { margin-top: auto; padding-top: 10px; }

/* Actions */
.co-primary-btn { background: var(--co-accent) !important; color: var(--co-on-accent) !important; }
.co-advanced-btn, .co-toggle .v-btn--active { color: var(--co-accent) !important; }
.co-toggle .v-btn--active { background: var(--co-soft) !important; font-weight: 800; }
.content-overview ::v-deep .v-btn { text-transform: none; letter-spacing: 0; }
.content-overview ::v-deep .v-btn:focus-visible,
.co-counting-notes summary:focus-visible { outline: 2px solid var(--co-accent); outline-offset: 2px; }
.co-filter-actions { border-top: 1px solid var(--co-border); padding-top: 12px; }

/* Fields and tables */
.content-overview ::v-deep .v-text-field--outlined fieldset { border-color: var(--co-border); border-radius: 10px; }
.content-overview ::v-deep .v-input--is-focused fieldset { border-color: var(--co-accent); }
.co-table ::v-deep .v-data-table__wrapper > table > thead > tr > th { font-size: 12px; }
.co-table ::v-deep .v-data-table__wrapper > table > tbody > tr > td { font-size: 13px; font-variant-numeric: tabular-nums; }
.co-table ::v-deep .v-data-footer { border-color: var(--co-border); color: var(--co-muted); }
.co-table ::v-deep .v-data-table__mobile-row { min-height: 36px; }

/* Dark mode: replace the pale light-theme fills */
.co-dark .co-icon.teal, .co-dark .co-avatar { background: rgba(34, 211, 238, .14); color: #67e8f9; }
.co-dark .co-icon.blue { background: rgba(96, 165, 250, .15); color: #93c5fd; }
.co-dark .co-icon.purple { background: rgba(167, 139, 250, .16); color: #c4b5fd; }
.co-dark .co-icon.green { background: rgba(52, 211, 153, .14); color: #6ee7b7; }
.co-dark .co-icon.amber { background: rgba(251, 191, 36, .14); color: #fcd34d; }
.co-dark .co-unsaved { color: #fcd34d; }
.content-overview.co-dark ::v-deep .v-chip.lighten-5,
.content-overview.co-dark ::v-deep .v-chip.lighten-3 { background-color: var(--co-track) !important; }
.content-overview.co-dark ::v-deep .v-chip.green { color: #6ee7b7 !important; }
.content-overview.co-dark ::v-deep .v-chip.orange { color: #fdba74 !important; }
.content-overview.co-dark ::v-deep .v-chip.cyan { color: #67e8f9 !important; }
.content-overview.co-dark ::v-deep .v-chip.grey { color: #cbd5e1 !important; }
.content-overview.co-dark ::v-deep .v-progress-linear__background { background: var(--co-track) !important; opacity: 1 !important; }

@media (max-width: 600px) {
  .co-header { flex-direction: column; }
  .co-refresh { width: 100%; }
  .co-actions-right { width: 100%; justify-content: flex-end; }
  .co-insight { padding: 15px; }
  .co-donut-layout { flex-direction: column; }
  .co-legend { width: 100%; }
}
@media (prefers-reduced-motion: reduce) {
  .co-bar-track > div { transition: none; }
}
</style>
