<template>
  <div class="manual-quizzes-page">
    <div class="page-header">
      <div>
        <h1 class="page-title">
          Manual Quizzes
        </h1>
        <p class="page-subtitle">
          Manage manually created quizzes.
        </p>
      </div>

      <div class="header-actions">
        <v-tooltip bottom>
          <template #activator="{ on }">
            <v-btn
              icon
              class="refresh-btn"
              :loading="loading"
              v-on="on"
              @click="loadQuizzes"
            >
              <v-icon>mdi-refresh</v-icon>
            </v-btn>
          </template>
          Refresh
        </v-tooltip>

        <v-btn
          class="primary-btn"
          :to="isTeacher ? '/teacher/manual-quiz-entry' : '/questions/manual-quiz-entry'"
        >
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Create Quiz
        </v-btn>
      </div>
    </div>

    <v-row class="summary-row">
      <v-col v-for="card in summaryCards" :key="card.label" cols="6" md="3">
        <div class="summary-card">
          <div class="summary-icon" :class="card.tone">
            <v-icon>{{ card.icon }}</v-icon>
          </div>
          <div>
            <div class="summary-label">
              {{ card.label }}
            </div>
            <div class="summary-value">
              {{ card.value }}
            </div>
          </div>
        </div>
      </v-col>
    </v-row>

    <v-card
      v-if="loading && !quizzes.length"
      flat
      class="panel-card state-card"
    >
      <v-progress-circular indeterminate size="36" width="3" color="var(--ql-accent)" />
      <div class="state-title">
        Loading quizzes...
      </div>
    </v-card>

    <v-card
      v-else-if="!quizzes.length"
      flat
      class="panel-card state-card"
    >
      <div class="state-icon">
        <v-icon size="40">
          mdi-clipboard-text-off-outline
        </v-icon>
      </div>
      <div class="state-title">
        No quizzes available
      </div>
      <div class="state-subtitle">
        Create your first manual quiz to get started.
      </div>
      <v-btn
        class="primary-btn mt-4"
        :to="isTeacher ? '/teacher/manual-quiz-entry' : '/questions/quiz-entry'"
      >
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Create Quiz
      </v-btn>
    </v-card>

    <v-card v-else flat class="panel-card list-card mt-4">
      <div class="list-toolbar">
        <span class="list-title">Quiz List</span>
        <v-chip small class="chip-cyan">
          {{ total }} {{ total === 1 ? 'Quiz' : 'Quizzes' }}
        </v-chip>
        <v-progress-circular
          v-if="loading"
          indeterminate
          size="16"
          width="2"
          color="var(--ql-accent)"
          class="ml-3"
        />
      </div>

      <div class="list-head">
        <div>Quiz</div>
        <div class="col-grade">
          Grade
        </div>
        <div class="col-subject">
          Subject
        </div>
        <div class="col-medium">
          Medium
        </div>
        <div class="col-questions">
          Questions
        </div>
        <div class="col-time">
          Time
        </div>
        <div class="col-status">
          Status
        </div>
        <div class="col-created">
          Created
        </div>
        <div class="col-actions">
          Actions
        </div>
      </div>

      <div
        v-for="quiz in quizzes"
        :key="quiz.id"
        class="list-row"
        tabindex="0"
        role="button"
        @click="viewQuiz(quiz)"
        @keyup.enter="viewQuiz(quiz)"
      >
        <div class="col-title">
          <div class="quiz-title">
            {{ quiz.title }}
          </div>
          <div class="quiz-topic">
            {{ quiz.topic || 'No topic' }}
          </div>
          <div class="row-meta">
            {{ gradeName(quiz) }} · {{ subjectName(quiz) }} · {{ mediumLabel(quiz.medium) }}
            · {{ questionCount(quiz) }} questions
            <span v-if="quiz.time_limit_minutes"> · {{ quiz.time_limit_minutes }} min</span>
            · {{ quiz.is_active ? 'Active' : 'Inactive' }}
          </div>
        </div>

        <div class="col-grade">
          <v-chip x-small class="chip-cyan">
            {{ gradeName(quiz) }}
          </v-chip>
        </div>

        <div class="col-subject">
          <v-chip x-small class="chip-violet">
            {{ subjectName(quiz) }}
          </v-chip>
        </div>

        <div class="col-medium">
          <v-chip x-small class="chip-green">
            {{ mediumLabel(quiz.medium) }}
          </v-chip>
        </div>

        <div class="col-questions question-stat">
          {{ questionCount(quiz) }}
        </div>

        <div class="col-time cell-muted">
          {{ quiz.time_limit_minutes ? quiz.time_limit_minutes + ' min' : '-' }}
        </div>

        <div class="col-status">
          <span
            class="status-pill"
            :class="quiz.is_active ? 'status-pill--active' : 'status-pill--inactive'"
          >
            <span class="status-dot" />
            {{ quiz.is_active ? 'Active' : 'Inactive' }}
          </span>
        </div>

        <div class="col-created cell-muted">
          {{ formatDate(quiz.created_at) }}
        </div>

        <div class="col-actions row-actions">
          <v-tooltip bottom>
            <template #activator="{ on }">
              <v-btn
                icon
                small
                class="act-view"
                v-on="on"
                @click.stop="viewQuiz(quiz)"
              >
                <v-icon size="19">
                  mdi-eye-outline
                </v-icon>
              </v-btn>
            </template>
            View quiz
          </v-tooltip>

          <v-tooltip bottom>
            <template #activator="{ on }">
              <v-btn
                v-if="canEditQuiz"
                icon
                small
                class="act-edit"
                v-on="on"
                @click.stop="editQuiz(quiz)"
              >
                <v-icon size="19">
                  mdi-pencil-outline
                </v-icon>
              </v-btn>
            </template>
            Edit quiz
          </v-tooltip>

          <v-tooltip bottom>
            <template #activator="{ on }">
              <v-btn
                icon
                small
                class="act-delete"
                v-on="on"
                @click.stop="confirmDelete(quiz)"
              >
                <v-icon size="19">
                  mdi-delete-outline
                </v-icon>
              </v-btn>
            </template>
            Delete quiz
          </v-tooltip>
        </div>
      </div>

      <div class="list-footer">
        <div class="per-page">
          <span>Rows per page</span>
          <v-select
            v-model="perPage"
            :items="perPageOptions"
            dense
            outlined
            hide-details
            class="dark-field per-page-select"
            @change="onPerPageChange"
          />
        </div>

        <div class="range-text">
          {{ rangeText }}
        </div>

        <v-pagination
          v-if="lastPage > 1"
          v-model="page"
          :length="lastPage"
          :total-visible="7"
          color="var(--ql-accent)"
          dark
          class="list-pagination"
          @input="loadQuizzes"
        />
      </div>
    </v-card>

    <!-- VIEW QUIZ DIALOG -->
    <v-dialog
      v-model="viewDialog"
      max-width="960"
      content-class="mq-dialog"
      overlay-color="#020617"
      :overlay-opacity="0.75"
      :fullscreen="$vuetify.breakpoint.xsOnly"
      scrollable
    >
      <v-card class="dialog-card" flat>
        <v-card-title class="dialog-header">
          <div v-if="selectedQuiz" class="dialog-header-content">
            <div class="dialog-title">
              {{ selectedQuiz.title }}
            </div>
            <div class="dialog-meta">
              {{ selectedQuiz.topic || 'No topic' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon aria-label="Close" @click="viewDialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>
        <v-divider class="dialog-divider" />

        <v-card-text class="dialog-body">
          <div v-if="!selectedQuiz" class="dialog-loading">
            <v-progress-circular indeterminate size="36" />
            <div>Loading quiz...</div>
          </div>

          <template v-else>
            <div class="detail-tiles">
              <div class="detail-tile">
                <div class="tile-label">
                  {{ selectedQuiz.government_exam_subject_id ? 'Government Exam' : 'Grade' }}
                </div>
                <div class="tile-value">
                  {{ gradeName(selectedQuiz) }}
                </div>
              </div>
              <div class="detail-tile">
                <div class="tile-label">
                  Subject
                </div>
                <div class="tile-value">
                  {{ subjectName(selectedQuiz) }}
                </div>
              </div>
              <div class="detail-tile">
                <div class="tile-label">
                  Medium
                </div>
                <div class="tile-value">
                  {{ mediumLabel(selectedQuiz.medium) }}
                </div>
              </div>
              <div class="detail-tile">
                <div class="tile-label">
                  Time limit
                </div>
                <div class="tile-value">
                  {{ selectedQuiz.time_limit_minutes ? selectedQuiz.time_limit_minutes + ' minutes' : '-' }}
                </div>
              </div>
            </div>

            <div class="detail-description">
              <div class="tile-label">
                Description
              </div>
              <div>{{ selectedQuiz.description || 'No description provided' }}</div>
            </div>

            <div class="questions-heading">
              Questions ({{ questionList.length }})
            </div>

            <div v-for="(question, index) in questionList" :key="question.id || index" class="quiz-question">
              <div class="question-header">
                <span class="question-number">{{ index + 1 }}</span>
                <div class="question-content">
                  <div class="question-text">
                    {{ question.question_text }}
                  </div>
                  <div v-if="question.admin_preview_url" class="question-image-wrapper">
                    <v-img :src="question.admin_preview_url" max-height="350" contain />
                  </div>
                </div>
              </div>

              <div class="options-grid">
                <div
                  v-for="option in sortedOptions(question)"
                  :key="option.id || option.option_key"
                  class="quiz-option"
                  :class="{ 'quiz-option--correct': isCorrect(question, option) }"
                >
                  <span class="option-key">{{ option.option_key }}</span>
                  <div class="option-content">
                    <span class="option-text">{{ option.option_text }}</span>
                    <v-img v-if="option.option_image" :src="option.option_image" max-width="220" max-height="160" contain />
                  </div>
                  <span v-if="isCorrect(question, option)" class="correct-tag">
                    <v-icon size="18">mdi-check-circle</v-icon> Correct
                  </span>
                </div>
              </div>

              <div v-if="question.explanation" class="explanation-box">
                <div class="explanation-heading">
                  Explanation
                </div>
                <div class="explanation-text">
                  {{ question.explanation }}
                </div>
              </div>
            </div>

            <div v-if="!questionList.length" class="dialog-empty">
              No questions found in this quiz.
            </div>
          </template>
        </v-card-text>

        <v-divider class="dialog-divider" />
        <v-card-actions class="dialog-footer">
          <v-btn v-if="selectedQuiz && canEditQuiz" outlined class="edit-dialog-btn" @click="editSelectedQuiz">
            <v-icon left size="17">
              mdi-pencil-outline
            </v-icon> Edit
          </v-btn>
          <v-spacer />
          <v-btn text class="clear-btn" @click="viewDialog = false">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- DELETE DIALOG -->
    <v-dialog v-model="deleteDialog" max-width="440" content-class="mq-dialog" :persistent="deleting">
      <v-card class="dialog-card">
        <v-card-text class="delete-body">
          <div class="delete-icon">
            <v-icon size="44">
              mdi-delete-alert-outline
            </v-icon>
          </div>
          <div class="delete-title">
            Delete this quiz?
          </div>
          <div class="delete-name">
            {{ quizToDelete ? quizToDelete.title : '' }}
          </div>
          <div>This action cannot be undone.</div>
        </v-card-text>
        <v-card-actions class="dialog-footer">
          <v-spacer />
          <v-btn text class="clear-btn" :disabled="deleting" @click="deleteDialog = false">
            Cancel
          </v-btn>
          <v-btn class="danger-btn" :loading="deleting" @click="deleteQuiz">
            Delete quiz
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <v-snackbar
      v-model="snackbar.show"
      :color="snackbar.color"
      :timeout="3500"
      bottom
    >
      {{ snackbar.message }}
      <template #action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar.show = false">
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
export default {
  name: 'ManualQuizzesPage',
  middleware: 'auth',

  layout () {
    let user = {}
    try {
      user = JSON.parse(localStorage.getItem('user') || '{}')
    } catch (e) {
      user = {}
    }

    return user.user_category === 'Teacher'
      ? 'teacher'
      : 'default'
  },

  data () {
    return {
      loading: false,
      deleting: false,
      requestId: 0,

      viewRequestId: 0,

      quizzes: [],
      total: 0,

      page: 1,
      perPage: 20,
      perPageOptions: [10, 20, 50],

      viewDialog: false,
      selectedQuiz: null,

      deleteDialog: false,
      quizToDelete: null,

      snackbar: {
        show: false,
        message: '',
        color: 'success'
      }
    }
  },

  computed: {
    lastPage () {
      return Math.max(1, Math.ceil(this.total / this.perPage))
    },

    isTeacher () {
      const storeUser = this.$store.state.auth?.user
      const localUser = this.getLocalUser()
      const category = storeUser?.user_category || localUser?.user_category
      return category === 'Teacher'
    },

    rangeText () {
      if (!this.total) { return '' }
      const start = (this.page - 1) * this.perPage + 1
      const end = Math.min(start + this.quizzes.length - 1, this.total)
      return `${start}-${end} of ${this.total}`
    },

    questionList () {
      return (this.selectedQuiz && this.selectedQuiz.questions) || []
    },

    summaryCards () {
      const questions = this.quizzes.reduce((sum, quiz) => sum + this.questionCount(quiz), 0)
      const active = this.quizzes.filter(quiz => quiz.is_active).length
      const timed = this.quizzes.filter(quiz => Number(quiz.time_limit_minutes) > 0)
      const avgTime = timed.length
        ? Math.round(timed.reduce((sum, quiz) => sum + Number(quiz.time_limit_minutes), 0) / timed.length)
        : 0

      return [
        { label: 'Total quizzes', value: this.total, icon: 'mdi-clipboard-text-multiple-outline', tone: 'cyan' },
        { label: 'Questions on page', value: questions, icon: 'mdi-help-circle-outline', tone: 'purple' },
        { label: 'Active on page', value: active, icon: 'mdi-check-circle-outline', tone: 'green' },
        { label: 'Avg. time on page', value: avgTime ? avgTime + ' min' : '-', icon: 'mdi-clock-outline', tone: 'amber' }
      ]
    }
  },

  mounted () {
    this.loadQuizzes()
  },

  methods: {
    getLocalUser () {
      try {
        return JSON.parse(localStorage.getItem('user') || '{}')
      } catch (e) {
        return {}
      }
    },

    async loadQuizzes () {
      const myRequest = ++this.requestId

      try {
        this.loading = true

        const response = await this.$axios.$get(
          '/admin/manual-quizzes',
          { params: { page: this.page, per_page: this.perPage } }
        )

        if (myRequest !== this.requestId) { return }

        const pagination = response.data || {}
        this.quizzes = pagination.data || []
        this.total = pagination.total || 0
      } catch (error) {
        if (myRequest !== this.requestId) { return }
        console.error('Load manual quizzes error:', error)
        this.showMessage('Unable to load manual quizzes.', 'error')
      } finally {
        if (myRequest === this.requestId) { this.loading = false }
      }
    },

    onPerPageChange () {
      this.page = 1
      this.loadQuizzes()
    },

    async viewQuiz (item) {
      if (!item || !item.id) { return }

      const myRequest = ++this.viewRequestId

      this.selectedQuiz = null
      this.viewDialog = true

      try {
        const response = await this.$axios.$get(
          `/admin/manual-quizzes/${item.id}`
        )

        if (
          myRequest !== this.viewRequestId ||
          !this.viewDialog
        ) {
          return
        }

        this.selectedQuiz = response.data || response
      } catch (error) {
        if (
          myRequest !== this.viewRequestId ||
          !this.viewDialog
        ) {
          return
        }

        console.error('View manual quiz error:', error)

        this.viewDialog = false

        this.showMessage(
          'Unable to load quiz details.',
          'error'
        )
      }
    },

    /* ------------------------------ Edit ------------------------------ */

    editQuiz (quiz) {
      if (!quiz || !quiz.id) { return }

      this.$router.push({
        path: this.isTeacher
          ? '/teacher/manual-quiz-entry'
          : '/questions/quiz-entry',
        query: { edit: quiz.id }
      })
    },

    editSelectedQuiz () {
      const quiz = this.selectedQuiz
      if (!quiz || !quiz.id) { return }

      this.viewDialog = false

      this.$router.push({
        path: this.isTeacher
          ? '/teacher/manual-quiz-entry'
          : '/questions/quiz-entry',
        query: { edit: quiz.id }
      })
    },

    /* ------------------------------ Delete ------------------------------ */

    confirmDelete (item) {
      this.quizToDelete = item
      this.deleteDialog = true
    },

    async deleteQuiz () {
      if (!this.quizToDelete) { return }

      try {
        this.deleting = true

        await this.$axios.$delete(
          `/admin/manual-quizzes/${this.quizToDelete.id}`
        )

        this.deleteDialog = false
        this.quizToDelete = null

        this.showMessage('Quiz deleted successfully.', 'success')

        if (this.quizzes.length === 1 && this.page > 1) {
          this.page--
        }

        await this.loadQuizzes()
      } catch (error) {
        console.error('Delete manual quiz error:', error)

        const message =
          error.response?.data?.message ||
          'Unable to delete quiz. It may contain answers from students.'

        this.showMessage(message, 'error')
      } finally {
        this.deleting = false
      }
    },

    /* ------------------------------ Helpers ------------------------------ */

    questionCount (quiz) {
      return quiz.questions_count || quiz.total_questions || 0
    },

    gradeName (quiz) {
      if (quiz && quiz.government_exam_subject_id) {
        return quiz.government_exam_subject?.exam?.name || 'Government Exam'
      }

      return quiz && quiz.grade ? quiz.grade.name : '-'
    },

    subjectName (quiz) {
      if (quiz && quiz.government_exam_subject_id) {
        return quiz.government_exam_subject?.name || '-'
      }

      return quiz && quiz.subject ? quiz.subject.name : '-'
    },

    sortedOptions (question) {
      return [...(question.options || [])].sort((a, b) =>
        String(a.option_key).localeCompare(String(b.option_key))
      )
    },

    isCorrect (question, option) {
      return !!question.correct_answer && option.option_key === question.correct_answer
    },

    mediumLabel (value) {
      const labels = { si: 'Sinhala', en: 'English', ta: 'Tamil' }
      return labels[value] || value || '-'
    },

    formatDate (value) {
      if (!value) { return '-' }
      return new Date(value).toLocaleDateString('en-GB')
    },

    showMessage (message, color = 'success') {
      this.snackbar.message = message
      this.snackbar.color = color
      this.snackbar.show = true
    }
  }
}
</script>

<style>
/* Theme tokens: your --ql-* variables win; the fallbacks follow Vuetify light/dark */
.manual-quizzes-page, .mq-dialog {
  --bg: var(--ql-panel, #ffffff);
  --soft: var(--ql-inset, #f6f8fb);
  --line: var(--ql-edge, #e2e8f0);
  --text: var(--ql-text, #0f172a);
  --muted: var(--ql-muted, #526077);
  --accent: var(--ql-accent, #0e7490);
  --on-accent: var(--ql-on-accent, #ffffff);
  --tint: var(--ql-accent-soft, rgba(8,145,178,.11));
  --violet: var(--ql-violet-text, #6d28d9);
  --violet-bg: var(--ql-violet-soft, rgba(124,58,237,.11));
  --green: var(--ql-green-text, #15803d);
  --green-bg: var(--ql-green-soft, rgba(22,163,74,.12));
  --amber: var(--ql-amber-text, #a16207);
  --amber-bg: var(--ql-amber-soft, rgba(202,138,4,.13));
  --red: var(--ql-red, #dc2626);
}
.theme--dark .manual-quizzes-page, .theme--dark .mq-dialog {
  --bg: var(--ql-panel, #111827);
  --soft: var(--ql-inset, #0b1220);
  --line: var(--ql-edge, #2b3850);
  --text: var(--ql-text, #f1f5f9);
  --muted: var(--ql-muted, #9fb0c7);
  --accent: var(--ql-accent, #22d3ee);
  --on-accent: var(--ql-on-accent, #06232b);
  --violet: var(--ql-violet-text, #c4b5fd);
  --green: var(--ql-green-text, #4ade80);
  --amber: var(--ql-amber-text, #fbbf24);
  --red: var(--ql-red, #f87171);
}
.manual-quizzes-page { padding-bottom: 40px; color: var(--text); }
.manual-quizzes-page .v-icon, .mq-dialog .v-icon { color: inherit !important; }
.manual-quizzes-page .page-header { display: flex; flex-wrap: wrap; justify-content: space-between; align-items: center; gap: 16px; margin-bottom: 20px; }
.manual-quizzes-page .page-title { font-size: 28px; font-weight: 800; letter-spacing: -.02em; }
.manual-quizzes-page .page-subtitle { margin: 4px 0 0; color: var(--muted); }
.manual-quizzes-page .header-actions { display: flex; gap: 10px; align-items: center; }
.manual-quizzes-page .refresh-btn { color: var(--accent); border: 1px solid var(--line); }
.manual-quizzes-page .primary-btn { background: var(--accent) !important; color: var(--on-accent) !important; }
.manual-quizzes-page .v-btn, .mq-dialog .v-btn { text-transform: none; letter-spacing: 0; font-weight: 700; border-radius: 10px; }
.manual-quizzes-page .v-btn--icon, .mq-dialog .v-btn--icon { border-radius: 10px; }

.manual-quizzes-page .summary-card, .manual-quizzes-page .panel-card { background: var(--bg) !important; border: 1px solid var(--line); border-radius: 14px; color: var(--text); }
.manual-quizzes-page .summary-card { display: flex; align-items: center; gap: 12px; padding: 16px; height: 100%; }
.manual-quizzes-page .summary-icon { display: grid; place-items: center; flex: 0 0 42px; height: 42px; border-radius: 12px; }
.manual-quizzes-page .summary-label { color: var(--muted); font-size: 12px; }
.manual-quizzes-page .summary-value { font-size: 22px; font-weight: 800; font-variant-numeric: tabular-nums; }
.manual-quizzes-page .cyan, .manual-quizzes-page .chip-cyan { background: var(--tint) !important; color: var(--accent) !important; }
.manual-quizzes-page .purple, .manual-quizzes-page .chip-violet { background: var(--violet-bg) !important; color: var(--violet) !important; }
.manual-quizzes-page .green, .manual-quizzes-page .chip-green { background: var(--green-bg) !important; color: var(--green) !important; }
.manual-quizzes-page .amber { background: var(--amber-bg); color: var(--amber); }

.manual-quizzes-page .state-card { display: flex; flex-direction: column; align-items: center; justify-content: center; min-height: 300px; padding: 32px; text-align: center; }
.manual-quizzes-page .state-icon { color: var(--muted); }
.manual-quizzes-page .state-title { margin-top: 14px; font-size: 17px; font-weight: 800; }
.manual-quizzes-page .state-subtitle { color: var(--muted); }

.manual-quizzes-page .list-card { overflow: hidden; }
.manual-quizzes-page .list-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 18px 20px 14px;
}
.manual-quizzes-page .list-title { font-size: 16px; font-weight: 800; }
.manual-quizzes-page .list-head, .manual-quizzes-page .list-row { display: grid; grid-template-columns: minmax(200px,1fr) 96px 130px 90px 76px 70px 96px 86px 112px; column-gap: 12px; align-items: center; padding: 10px 20px; border-top: 1px solid var(--line); }
.manual-quizzes-page .list-head { background: var(--soft); color: var(--muted); font-size: 12px; font-weight: 700; }
.manual-quizzes-page .list-row { min-height: 70px; cursor: pointer; box-shadow: inset 3px 0 transparent; }
.manual-quizzes-page .list-row:hover { background: var(--soft); }
.manual-quizzes-page .list-row:hover, .manual-quizzes-page .list-row:focus-visible { box-shadow: inset 3px 0 var(--accent); }
.manual-quizzes-page .list-row:focus-visible { outline: 2px solid var(--accent); outline-offset: -2px; }
.manual-quizzes-page .col-title { min-width: 0; overflow-wrap: anywhere; }
.manual-quizzes-page .quiz-title { font-weight: 700; }
.manual-quizzes-page .quiz-topic, .manual-quizzes-page .row-meta, .manual-quizzes-page .cell-muted { color: var(--muted); font-size: 12.5px; }
.manual-quizzes-page .row-meta { display: none; margin-top: 4px; }
.manual-quizzes-page .col-questions { text-align: center; font-weight: 800; }
.manual-quizzes-page .status-pill { display: inline-flex; align-items: center; gap: 6px; padding: 3px 9px; border-radius: 20px; font-size: 12px; font-weight: 700; }
.manual-quizzes-page .status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.manual-quizzes-page .status-pill--active { background: var(--green-bg); color: var(--green); }
.manual-quizzes-page .status-pill--inactive { background: var(--soft); color: var(--muted); }
.manual-quizzes-page .row-actions { display: flex; justify-content: flex-end; }
.manual-quizzes-page .act-view { color: var(--accent); }
.manual-quizzes-page .act-edit { color: var(--amber); }
.manual-quizzes-page .act-delete { color: var(--red); }
.manual-quizzes-page .list-footer { display: flex; flex-wrap: wrap; align-items: center; gap: 16px; padding: 12px 20px; border-top: 1px solid var(--line); color: var(--muted); font-size: 13px; }
.manual-quizzes-page .per-page { display: flex; align-items: center; gap: 10px; }
.manual-quizzes-page .per-page-select { width: 90px; }
.manual-quizzes-page .list-pagination { margin-left: auto; width: auto; }
.manual-quizzes-page .v-pagination__item:not(.v-pagination__item--active), .manual-quizzes-page .v-pagination__navigation { background: var(--soft) !important; color: var(--text) !important; }
.manual-quizzes-page .v-pagination__item--active { color: var(--on-accent) !important; }

.mq-dialog { border-radius: 16px; }
.mq-dialog .dialog-card { background: var(--bg) !important; color: var(--text); }
.mq-dialog .dialog-header { flex-wrap: nowrap; align-items: flex-start; padding: 18px 22px; }
.mq-dialog .dialog-header-content { min-width: 0; }
.mq-dialog .dialog-title { font-size: 20px; font-weight: 800; line-height: 1.4; word-break: break-word; }
.mq-dialog .dialog-meta, .mq-dialog .tile-label { color: var(--muted); font-size: 12px; font-weight: 500; }
.mq-dialog .dialog-divider { border-color: var(--line) !important; }
.mq-dialog .dialog-body { padding: 20px 22px !important; color: var(--text) !important; }
.mq-dialog .dialog-footer { padding: 12px 20px; }
.mq-dialog .dialog-loading, .mq-dialog .dialog-empty { padding: 48px 16px; text-align: center; color: var(--muted); }
.mq-dialog .detail-tiles { display: grid; grid-template-columns: repeat(4, minmax(0,1fr)); gap: 10px; }
.mq-dialog .detail-tile, .mq-dialog .detail-description { padding: 12px 14px; background: var(--soft); border-radius: 10px; overflow-wrap: anywhere; }
.mq-dialog .tile-value { font-weight: 700; }
.mq-dialog .detail-description { margin-top: 10px; white-space: normal; }
.mq-dialog .questions-heading { margin: 24px 0 12px; font-size: 16px; font-weight: 800; }
.mq-dialog .quiz-question { margin-bottom: 14px; padding: 18px; border: 1px solid var(--line); border-radius: 12px; }
.mq-dialog .question-header { display: flex; gap: 12px; }
.mq-dialog .question-number { display: grid; place-items: center; flex: 0 0 32px; height: 32px; border-radius: 9px; background: var(--violet-bg); color: var(--violet); font-weight: 800; }
.mq-dialog .question-content, .mq-dialog .option-content { flex: 1; min-width: 0; overflow-wrap: anywhere; }
.mq-dialog .question-text { font-size: 15.5px; line-height: 1.75; white-space: pre-wrap; }
.mq-dialog .question-image-wrapper { margin-top: 12px; max-width: 100%; width: 500px; }
.mq-dialog .options-grid { display: grid; grid-template-columns: repeat(2, minmax(0,1fr)); gap: 10px; margin-top: 16px; }
.mq-dialog .quiz-option { display: flex; align-items: center; gap: 10px; padding: 10px 12px; border: 1px solid var(--line); border-radius: 10px; }
.mq-dialog .option-key { display: grid; place-items: center; flex: 0 0 28px; height: 28px; border-radius: 8px; background: var(--soft); font-weight: 800; }
.mq-dialog .option-text { white-space: pre-wrap; }
.mq-dialog .quiz-option--correct { border-color: var(--green); background: var(--green-bg); }
.mq-dialog .correct-tag { display: flex; align-items: center; gap: 4px; color: var(--green); font-size: 12px; font-weight: 700; }
.mq-dialog .explanation-box { margin-top: 14px; padding: 12px 14px; background: var(--tint); border-radius: 10px; }
.mq-dialog .explanation-heading { color: var(--accent); font-weight: 800; font-size: 13px; }
.mq-dialog .explanation-text { white-space: pre-wrap; line-height: 1.7; }
.mq-dialog .edit-dialog-btn { color: var(--amber); }
.mq-dialog .clear-btn { color: var(--muted); }
.mq-dialog .danger-btn { background: var(--red) !important; color: var(--bg) !important; }
.mq-dialog .delete-body { padding: 28px !important; text-align: center; color: var(--text) !important; }
.mq-dialog .delete-icon, .mq-dialog .delete-name { color: var(--red); }
.mq-dialog .delete-title { margin: 12px 0 6px; font-size: 19px; font-weight: 800; }
.mq-dialog .delete-name { font-weight: 700; margin-bottom: 8px; overflow-wrap: anywhere; }

@media (max-width: 1350px) {
  .manual-quizzes-page .list-head, .manual-quizzes-page .list-row { grid-template-columns: minmax(180px,1fr) 90px 120px 80px 76px 96px 112px; }
  .manual-quizzes-page .col-time, .manual-quizzes-page .col-created { display: none; }
}
@media (max-width: 1050px) {
  .manual-quizzes-page .list-head, .manual-quizzes-page .list-row { grid-template-columns: minmax(0,1fr) 76px 96px 112px; }
  .manual-quizzes-page .col-grade, .manual-quizzes-page .col-subject, .manual-quizzes-page .col-medium { display: none; }
  .manual-quizzes-page .row-meta { display: block; }
}
@media (max-width: 700px) {
  .manual-quizzes-page .list-head, .manual-quizzes-page .list-row .col-questions, .manual-quizzes-page .list-row .col-status { display: none; }
  .manual-quizzes-page .list-row { grid-template-columns: minmax(0,1fr) auto; padding: 12px; }
  .manual-quizzes-page .list-pagination { margin-left: 0; width: 100%; }
  .mq-dialog .detail-tiles { grid-template-columns: repeat(2, minmax(0,1fr)); }
  .mq-dialog .options-grid { grid-template-columns: minmax(0,1fr); }
  .mq-dialog .quiz-question { padding: 14px; }
}
.mq-dialog .quiz-option--correct > .v-icon { color: var(--green) !important; }
</style>
