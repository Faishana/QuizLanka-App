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

    <v-card v-else flat class="panel-card list-card">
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
      max-width="1100"
      content-class="manual-quiz-view-dialog"
      overlay-color="#020617"
      :overlay-opacity="0.75"
      scrollable
    >
      <v-card
        class="dialog-card quiz-view-card"
        flat
      >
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
          <v-btn icon class="close-btn" @click="viewDialog = false">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-divider class="dialog-divider" />

        <v-card-text class="dialog-body">
          <div v-if="!selectedQuiz" class="dialog-loading">
            <v-progress-circular indeterminate color="var(--ql-accent)" size="36" />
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
              <div class="description-text">
                {{ selectedQuiz.description || 'No description provided' }}
              </div>
            </div>

            <div class="questions-heading">
              Questions ({{ questionList.length }})
            </div>

            <div
              v-for="(question, index) in questionList"
              :key="question.id || index"
              class="quiz-question"
            >
              <div class="question-header">
                <span class="question-number">{{ index + 1 }}</span>

                <div class="question-content">
                  <div class="question-text">
                    {{ question.question_text }}
                  </div>

                  <!-- Question Image -->
                  <div
                    v-if="question.admin_preview_url"
                    class="question-image-wrapper"
                  >
                    <v-img
                      :src="question.admin_preview_url"
                      max-width="500"
                      max-height="350"
                      contain
                      class="question-image"
                    >
                      <template #placeholder>
                        <div class="image-placeholder">
                          <v-progress-circular
                            indeterminate
                            color="var(--ql-accent)"
                          />
                        </div>
                      </template>
                    </v-img>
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
                    <span class="option-text">
                      {{ option.option_text }}
                    </span>

                    <v-img
                      v-if="option.option_image"
                      :src="option.option_image"
                      max-width="220"
                      max-height="160"
                      contain
                      class="option-image"
                    />
                  </div>

                  <v-icon
                    v-if="isCorrect(question, option)"
                    size="18"
                    color="var(--ql-green-text)"
                  >
                    mdi-check-circle
                  </v-icon>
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
          <v-btn
            v-if="selectedQuiz && canEditQuiz"
            outlined
            class="edit-dialog-btn"
            @click="editSelectedQuiz"
          >
            <v-icon left size="17">
              mdi-pencil-outline
            </v-icon>
            Edit
          </v-btn>
          <v-spacer />
          <v-btn text class="clear-btn" @click="viewDialog = false">
            Close
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- DELETE DIALOG -->
    <v-dialog v-model="deleteDialog" max-width="440">
      <v-card class="dialog-card">
        <v-card-text class="delete-body">
          <div class="delete-icon">
            <v-icon size="40">
              mdi-delete-alert-outline
            </v-icon>
          </div>
          <div class="delete-title">
            Delete Manual Quiz?
          </div>
          <div class="delete-name">
            {{ quizToDelete ? quizToDelete.title : '' }}
          </div>
          <div class="delete-message">
            Are you sure you want to delete this quiz? This action cannot be undone.
          </div>
        </v-card-text>
        <v-card-actions class="dialog-footer">
          <v-spacer />
          <v-btn text class="clear-btn" @click="deleteDialog = false">
            Cancel
          </v-btn>
          <v-btn class="danger-btn" :loading="deleting" @click="deleteQuiz">
            Delete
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

<style scoped>
/* =========================================================
   PAGE
========================================================= */
.manual-quizzes-page { padding-bottom: 40px; }

.page-header {
  display: flex;
  align-items: flex-end;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 16px;
  margin-bottom: 22px;
}
.page-title { font-size: 28px; font-weight: 800; color: var(--ql-text); margin: 0; }
.page-subtitle { color: var(--ql-muted); font-size: 14px; margin: 6px 0 0; }
.header-actions { display: flex; align-items: center; gap: 10px; }
.refresh-btn { color: var(--ql-accent) !important; }

.primary-btn {
  background: var(--ql-accent) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  text-transform: none;
  box-shadow: none !important;
}
.danger-btn {
  background: var(--ql-red) !important;
  color: #ffffff !important;
  font-weight: 700;
  text-transform: none;
}
.clear-btn { color: var(--ql-muted) !important; text-transform: none; font-weight: 600; }

.edit-dialog-btn {
  border-color: var(--ql-amber-text) !important;
  color: var(--ql-amber-text) !important;
  text-transform: none;
  font-weight: 700;
}

.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-panel) !important;
  border: 1px solid var(--ql-edge) !important;
  border-radius: 14px !important;
}

/* =========================================================
   SUMMARY
========================================================= */

.question-content {
  flex: 1;
  min-width: 0;
}

.question-content {
  flex: 1;
  min-width: 0;
}

.question-image-wrapper {
  margin-top: 16px;
  padding: 12px;
  background: rgba(255, 255, 255, 0.03);
  border: 1px solid rgba(148, 163, 184, 0.15);
  border-radius: 12px;
  width: fit-content;
  max-width: 100%;
}

.question-image {
  border-radius: 8px;
}

.image-placeholder {
  display: flex;
  justify-content: center;
  align-items: center;
  min-height: 120px;
}

.option-content {
  flex: 1;
  min-width: 0;
}

.option-image {
  margin-top: 8px;
  border-radius: 8px;
}

.summary-row { margin-bottom: 8px; }
.summary-card {
  box-shadow: var(--ql-shadow);
  min-height: 86px;
  padding: 16px;
  border-radius: 14px;
  background: var(--ql-panel);
  border: 1px solid var(--ql-edge);
  display: flex;
  align-items: center;
  gap: 13px;
}
.summary-icon {
  width: 44px;
  height: 44px;
  border-radius: 11px;
  display: flex;
  align-items: center;
  justify-content: center;
}
.summary-icon.cyan { background: var(--ql-accent-soft); color: var(--ql-accent); }
.summary-icon.purple { background: var(--ql-violet-soft); color: var(--ql-violet-text); }
.summary-icon.green { background: var(--ql-green-soft); color: var(--ql-green-text); }
.summary-icon.amber { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.summary-label { color: var(--ql-faint); font-size: 11px; font-weight: 600; margin-bottom: 3px; }
.summary-value { color: var(--ql-text); font-size: 22px; font-weight: 800; }

/* =========================================================
   STATES
========================================================= */
.state-card {
  min-height: 300px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  text-align: center;
  padding: 32px;
}
.state-icon {
  width: 72px;
  height: 72px;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ql-inset);
  color: var(--ql-faint);
}
.state-title { color: var(--ql-text-2); font-size: 17px; font-weight: 800; margin-top: 16px; }
.state-subtitle { color: var(--ql-faint); font-size: 13px; margin-top: 6px; }

/* =========================================================
   LIST VIEW
========================================================= */
.list-card { overflow: hidden; }

.list-toolbar {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 14px 20px;
  border-bottom: 1px solid var(--ql-edge);
}
.list-title { color: var(--ql-text); font-size: 16px; font-weight: 700; }

.list-head,
.list-row {
  display: grid;
  grid-template-columns:
    minmax(220px, 1fr)
    100px
    140px
    90px
    90px
    80px
    100px
    100px
    124px;
  align-items: center;
  column-gap: 14px;
  padding: 0 20px;
}

.list-head {
  min-height: 44px;
  background: var(--ql-subtle);
  border-bottom: 1px solid var(--ql-edge);
  color: var(--ql-faint);
  font-size: 11px;
  font-weight: 700;
  letter-spacing: 0.5px;
  text-transform: uppercase;
}
.list-head .col-questions,
.list-head .col-actions,
.list-row .col-questions,
.list-row .col-actions { text-align: right; }

.list-row {
  min-height: 68px;
  padding-top: 10px;
  padding-bottom: 10px;
  border-bottom: 1px solid var(--ql-edge);
  border-left: 3px solid transparent;
  cursor: pointer;
  transition: background 0.15s ease, border-color 0.15s ease;
}
.list-row:hover,
.list-row:focus-visible {
  background: var(--ql-hover);
  border-left-color: var(--ql-accent);
  outline: none;
}

.col-title { min-width: 0; }
.quiz-title {
  color: var(--ql-text);
  font-size: 14.5px;
  font-weight: 700;
  line-height: 1.4;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
}
.quiz-topic { color: var(--ql-faint); font-size: 12px; margin-top: 2px; }
.row-meta { display: none; color: var(--ql-faint); font-size: 11.5px; margin-top: 4px; }

.cell-muted { color: var(--ql-muted); font-size: 13px; }

.chip-cyan { background: var(--ql-accent-soft) !important; color: var(--ql-accent) !important; }
.chip-violet { background: var(--ql-violet-soft) !important; color: var(--ql-violet-text) !important; }
.chip-green { background: var(--ql-green-soft) !important; color: var(--ql-green-text) !important; }

.question-stat { color: var(--ql-accent); font-size: 14px; font-weight: 800; }

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 3px 10px;
  border-radius: 20px;
  font-size: 11.5px;
  font-weight: 700;
}
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.status-pill--active { background: var(--ql-green-soft); color: var(--ql-green-text); }
.status-pill--inactive { background: var(--ql-neutral-soft); color: var(--ql-muted); }

.row-actions { display: flex; align-items: center; justify-content: flex-end; gap: 2px; }
.act-view { color: var(--ql-accent) !important; }
.act-edit { color: var(--ql-amber-text) !important; }
.act-edit:hover { color: var(--ql-amber-text) !important; }
.act-delete { color: var(--ql-faint) !important; }
.act-delete:hover { color: var(--ql-red) !important; }

/* footer */
.list-footer {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 16px;
  padding: 12px 20px;
  border-top: 1px solid var(--ql-edge);
}
.per-page { display: flex; align-items: center; gap: 10px; color: var(--ql-muted); font-size: 12.5px; }
.per-page-select { width: 82px; }
.range-text { color: var(--ql-muted); font-size: 12.5px; }
.list-pagination { margin-left: auto; }

.dark-field ::v-deep .v-input__slot { background: var(--ql-field-solid) !important; min-height: 34px !important; }
.dark-field ::v-deep fieldset { border-color: var(--ql-edge-strong) !important; }
.dark-field ::v-deep .v-select__selection { color: var(--ql-text) !important; }
.dark-field ::v-deep .v-icon { color: var(--ql-faint) !important; }

/* =========================================================
   DIALOGS
========================================================= */
.dialog-card {
  background: var(--ql-panel) !important;
  border: 1px solid var(--ql-edge) !important;
  border-radius: 16px !important;
}
.dialog-header { display: flex; align-items: flex-start; padding: 20px 22px !important; }
.dialog-header-content { min-width: 0; }
.dialog-title { color: var(--ql-text); font-size: 19px; font-weight: 800; line-height: 1.4; }
.dialog-meta { color: var(--ql-faint); font-size: 12px; margin-top: 4px; }
.close-btn { color: var(--ql-faint) !important; }
.dialog-divider { border-color: var(--ql-edge) !important; }
.dialog-body { max-height: 70vh; padding: 20px 22px 24px !important; }
.dialog-footer { padding: 12px 20px !important; }

.dialog-loading {
  min-height: 240px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 14px;
  color: var(--ql-faint);
  font-size: 13px;
}
.dialog-empty { padding: 32px; text-align: center; color: var(--ql-faint); font-size: 13px; }

.detail-tiles { display: grid; grid-template-columns: repeat(4, 1fr); gap: 10px; }
.detail-tile { padding: 12px 14px; border-radius: 10px; background: var(--ql-inset); border: 1px solid var(--ql-edge); }
.tile-label { color: var(--ql-faint); font-size: 10.5px; font-weight: 600; text-transform: uppercase; letter-spacing: 0.4px; }
.tile-value { color: var(--ql-text-2); font-size: 13.5px; font-weight: 700; margin-top: 4px; }

.detail-description { margin-top: 18px; }
.description-text { color: var(--ql-muted); font-size: 13.5px; line-height: 1.6; margin-top: 4px; }

.questions-heading {
  color: var(--ql-text);
  font-size: 15px;
  font-weight: 800;
  margin: 24px 0 4px;
  padding-top: 18px;
  border-top: 1px solid var(--ql-edge);
}

.quiz-question { padding: 18px 0; border-bottom: 1px solid var(--ql-edge); }
.quiz-question:last-child { border-bottom: none; }
.question-header { display: flex; align-items: flex-start; gap: 12px; }
.question-number {
  min-width: 30px;
  height: 30px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 8px;
  background: var(--ql-violet-soft);
  color: var(--ql-violet-text);
  font-size: 12px;
  font-weight: 800;
}
.question-text { color: #f8fafc; font-size: 14.5px; line-height: 1.6; padding-top: 3px; white-space: pre-wrap; }

.options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 9px; margin-top: 14px; }
.quiz-option {
  display: flex;
  align-items: center;
  gap: 10px;
  padding: 9px 11px;
  border-radius: 9px;
  border: 1px solid var(--ql-edge);
  background: var(--ql-inset);
}
.quiz-option--correct { border-color: var(--ql-green-border); background: var(--ql-green-faint); }
.option-key {
  width: 26px;
  height: 26px;
  flex: 0 0 26px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 7px;
  background: var(--ql-raised);
  color: var(--ql-accent);
  font-size: 11px;
  font-weight: 800;
}
.quiz-option--correct .option-key { background: #4ade80; color: #052e16; }
.option-text { flex: 1; color: #cbd5e1; font-size: 13px; line-height: 1.5; }

.explanation-box {
  margin-top: 14px;
  padding: 11px 14px;
  border-left: 3px solid var(--ql-accent);
  border-radius: 8px;
  background: var(--ql-hover);
}
.explanation-heading { color: var(--ql-accent); font-size: 11.5px; font-weight: 800; }
.explanation-text { color: var(--ql-muted); font-size: 12.5px; line-height: 1.65; margin-top: 4px; white-space: pre-wrap; }

.delete-body { text-align: center; padding: 30px 28px 14px !important; }
.delete-icon {
  width: 68px;
  height: 68px;
  margin: 0 auto;
  border-radius: 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: var(--ql-red-faint);
  color: var(--ql-red);
}
.delete-title { color: var(--ql-text); font-size: 19px; font-weight: 800; margin-top: 16px; }
.delete-name { color: var(--ql-red); font-size: 13.5px; font-weight: 700; margin-top: 6px; }
.delete-message { color: var(--ql-faint); font-size: 12.5px; line-height: 1.6; margin-top: 12px; }

/* =========================================================
   RESPONSIVE
========================================================= */
@media (max-width: 1350px) {
  .list-head,
  .list-row {
    grid-template-columns: minmax(200px, 1fr) 100px 140px 90px 90px 100px 124px;
  }
  .col-time,
  .col-created { display: none; }
}

@media (max-width: 1050px) {
  .list-head,
  .list-row {
    grid-template-columns: minmax(180px, 1fr) 90px 100px 124px;
  }
  .col-grade,
  .col-subject,
  .col-medium { display: none; }
  .row-meta { display: block; }
}

@media (max-width: 700px) {
  .list-head { display: none; }
  .list-row {
    grid-template-columns: minmax(0, 1fr) auto;
    padding-left: 14px;
    padding-right: 10px;
  }
  .col-questions,
  .col-status { display: none; }
  .options-grid { grid-template-columns: 1fr; }
  .detail-tiles { grid-template-columns: 1fr 1fr; }
  .list-pagination { margin-left: 0; }
}
</style>

<style>
/* =========================================================
   MANUAL QUIZ VIEW DIALOG
========================================================= */

.manual-quiz-view-dialog {
  --quiz-bg: #111827;
  --quiz-surface: #1e293b;
  --quiz-inset: #0f172a;
  --quiz-border: #334155;
  --quiz-text: #f1f5f9;
  --quiz-muted: #94a3b8;
  --quiz-accent: #22d3ee;

  background: var(--quiz-bg) !important;
  border: 1px solid var(--quiz-border) !important;
  border-radius: 18px !important;
  overflow: hidden !important;

  box-shadow:
    0 24px 80px rgba(0, 0, 0, 0.55) !important;
}

/* Main card */

.manual-quiz-view-dialog .quiz-view-card {
  background: var(--quiz-bg) !important;
  color: var(--quiz-text) !important;
  border: none !important;
  border-radius: 18px !important;
  opacity: 1 !important;
}

/* Header */

.manual-quiz-view-dialog .dialog-header {
  background: var(--quiz-bg) !important;
  padding: 22px 26px !important;
  flex-shrink: 0;
}

.manual-quiz-view-dialog .dialog-header-content {
  flex: 1;
  min-width: 0;
}

.manual-quiz-view-dialog .dialog-title {
  color: var(--quiz-text) !important;
  font-size: 21px;
  font-weight: 800;
  overflow-wrap: anywhere;
}

.manual-quiz-view-dialog .dialog-meta {
  color: var(--quiz-muted) !important;
  font-size: 13px;
  margin-top: 6px;
}

.manual-quiz-view-dialog .close-btn {
  color: var(--quiz-muted) !important;
}

/* Body */

.manual-quiz-view-dialog .dialog-body {
  background: var(--quiz-bg) !important;
  color: var(--quiz-text) !important;
  padding: 24px 26px !important;
  max-height: 72vh;
  min-height: 0;
  overflow-y: auto !important;
  overflow-x: hidden !important;
  scrollbar-width: thin;
  scrollbar-color: #475569 #111827;
}

/* Scrollbar */

.manual-quiz-view-dialog .dialog-body::-webkit-scrollbar {
  width: 7px;
}

.manual-quiz-view-dialog .dialog-body::-webkit-scrollbar-track {
  background: #111827;
}

.manual-quiz-view-dialog .dialog-body::-webkit-scrollbar-thumb {
  background: #475569;
  border-radius: 10px;
}

/* Quiz information */

.manual-quiz-view-dialog .detail-tiles {
  display: grid;
  grid-template-columns: repeat(4, minmax(0, 1fr));
  gap: 12px;
}

.manual-quiz-view-dialog .detail-tile {
  background: var(--quiz-surface) !important;
  border: 1px solid var(--quiz-border) !important;
  border-radius: 12px;
  padding: 16px;
}

.manual-quiz-view-dialog .tile-label {
  color: var(--quiz-muted) !important;
  font-size: 11px;
  font-weight: 700;
  text-transform: uppercase;
}

.manual-quiz-view-dialog .tile-value {
  color: var(--quiz-text) !important;
  font-size: 14px;
  font-weight: 700;
  line-height: 1.6;
  margin-top: 7px;
  overflow-wrap: anywhere;
}

/* Description */

.manual-quiz-view-dialog .detail-description {
  margin-top: 18px;
  padding: 16px;
  background: var(--quiz-inset);
  border: 1px solid var(--quiz-border);
  border-radius: 12px;
}

.manual-quiz-view-dialog .description-text {
  color: var(--quiz-muted) !important;
  line-height: 1.7;
  white-space: pre-wrap;
}

/* Questions heading */

.manual-quiz-view-dialog .questions-heading {
  color: var(--quiz-text) !important;
  font-size: 17px;
  font-weight: 800;
  border: none;
  margin: 24px 0 16px;
  padding: 0;
}

/* Individual question card */

.manual-quiz-view-dialog .quiz-question {
  background: var(--quiz-surface) !important;
  border: 1px solid var(--quiz-border) !important;
  border-radius: 14px;
  padding: 20px;
  margin-bottom: 16px;
}

.manual-quiz-view-dialog .question-header {
  display: flex;
  align-items: flex-start;
  gap: 14px;
}

.manual-quiz-view-dialog .question-number {
  background: #164e63 !important;
  color: #67e8f9 !important;
  min-width: 34px;
  height: 34px;
  border-radius: 9px;
  font-size: 13px;
}

.manual-quiz-view-dialog .question-content {
  flex: 1;
  min-width: 0;
}

.manual-quiz-view-dialog .question-text {
  color: var(--quiz-text) !important;
  font-size: 16px;
  font-weight: 500;
  line-height: 1.9;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Answer options */

.manual-quiz-view-dialog .options-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 12px;
  margin-top: 20px;
}

.manual-quiz-view-dialog .quiz-option {
  display: flex;
  align-items: center;
  gap: 12px;
  min-height: 56px;
  padding: 12px;
  background: var(--quiz-inset) !important;
  border: 1px solid var(--quiz-border) !important;
  border-radius: 10px;
}

.manual-quiz-view-dialog .option-key {
  background: #334155 !important;
  color: #67e8f9 !important;
  width: 30px;
  height: 30px;
  flex: 0 0 30px;
  border-radius: 8px;
}

.manual-quiz-view-dialog .option-text {
  color: var(--quiz-text) !important;
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
  overflow-wrap: anywhere;
}

/* Correct answer */

.manual-quiz-view-dialog .quiz-option--correct {
  background: #052e25 !important;
  border: 1px solid #22c55e !important;
}

.manual-quiz-view-dialog .quiz-option--correct .option-key {
  background: #4ade80 !important;
  color: #052e16 !important;
}

.manual-quiz-view-dialog .quiz-option--correct .option-text {
  color: #bbf7d0 !important;
}

.manual-quiz-view-dialog .quiz-option--correct .v-icon {
  color: #4ade80 !important;
}

/* Explanation */

.manual-quiz-view-dialog .explanation-box {
  background: #0c2434 !important;
  border-left: 3px solid #22d3ee !important;
  border-radius: 9px;
  padding: 14px 16px;
  margin-top: 16px;
}

.manual-quiz-view-dialog .explanation-heading {
  color: #67e8f9 !important;
  font-size: 12px;
  font-weight: 800;
}

.manual-quiz-view-dialog .explanation-text {
  color: #cbd5e1 !important;
  font-size: 14px;
  line-height: 1.8;
  margin-top: 6px;
}

/* Images */

.manual-quiz-view-dialog .question-image-wrapper {
  background: var(--quiz-inset) !important;
  border: 1px solid var(--quiz-border) !important;
  border-radius: 12px;
  max-width: 100%;
}

/* Footer */

.manual-quiz-view-dialog .dialog-footer {
  background: var(--quiz-bg) !important;
  padding: 16px 24px !important;
  flex-shrink: 0;
}

.manual-quiz-view-dialog .dialog-divider {
  border-color: var(--quiz-border) !important;
}

.manual-quiz-view-dialog .edit-dialog-btn {
  color: #fbbf24 !important;
  border-color: #fbbf24 !important;
}

.manual-quiz-view-dialog .clear-btn {
  color: #cbd5e1 !important;
}

.manual-quiz-view-dialog .dialog-loading,
.manual-quiz-view-dialog .dialog-empty {
  color: var(--quiz-muted) !important;
}

/* Responsive */

@media (max-width: 800px) {
  .manual-quiz-view-dialog .detail-tiles {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }

  .manual-quiz-view-dialog .dialog-body {
    padding: 16px !important;
  }

  .manual-quiz-view-dialog .quiz-question {
    padding: 15px;
  }
}

@media (max-width: 600px) {
  .manual-quiz-view-dialog .options-grid {
    grid-template-columns: minmax(0, 1fr);
  }

  .manual-quiz-view-dialog .dialog-title {
    font-size: 17px;
  }

  .manual-quiz-view-dialog .question-text {
    font-size: 15px;
  }

  .manual-quiz-view-dialog .dialog-header {
    padding: 16px !important;
  }
}
</style>
