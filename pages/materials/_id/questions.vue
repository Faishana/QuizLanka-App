<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-5">
      <v-btn
        icon
        class="back-btn mr-3"
        aria-label="Back to materials"
        @click="$router.push('/materials')"
      >
        <v-icon>mdi-arrow-left</v-icon>
      </v-btn>

      <div class="head-text">
        <h1 class="page-title">
          Generated questions
        </h1>
        <p class="page-subtitle">
          Review each question, fix anything that’s wrong, then approve or reject it.
        </p>
      </div>

      <v-spacer />

      <v-btn
        outlined
        class="refresh-btn"
        :loading="refreshing"
        @click="loadQuestions(true)"
      >
        <v-icon left size="18">
          mdi-refresh
        </v-icon>
        Refresh
      </v-btn>
    </div>

    <!-- ============ LOADING ============ -->
    <div v-if="loading">
      <v-skeleton-loader
        v-for="n in 3"
        :key="n"
        type="article"
        class="skeleton mb-4"
      />
    </div>

    <!-- ============ EMPTY ============ -->
    <div v-else-if="questions.length === 0" class="empty-panel">
      <v-icon size="44" color="#475569">
        mdi-help-circle-outline
      </v-icon>
      <div class="empty-title">
        No questions yet
      </div>
      <p class="empty-text mb-0">
        Questions appear here once this material has finished processing. Try refreshing in a moment.
      </p>
    </div>

    <template v-else>
      <!-- ============ PROGRESS ============ -->
      <div class="progress-card mb-4">
        <div class="progress-top">
          <div>
            <div class="progress-title">
              {{ countFor('approved') }} of {{ questions.length }} approved
            </div>
            <div class="progress-sub">
              {{ countFor('pending_review') }} waiting for review ·
              {{ countFor('rejected') }} rejected
            </div>
          </div>
          <div class="progress-percent">
            {{ approvedPercent }}%
          </div>
        </div>
        <v-progress-linear
          :value="approvedPercent"
          height="8"
          rounded
          color="#34D399"
          background-color="rgba(148, 163, 184, 0.16)"
        />
      </div>

      <!-- ============ TOOLBAR ============ -->
      <div class="toolbar mb-4">
        <v-tabs
          v-model="statusTab"
          background-color="transparent"
          class="status-tabs"
          show-arrows
          height="44"
        >
          <v-tab v-for="t in statusTabs" :key="t.value || 'all'">
            {{ t.label }}
            <span class="tab-count">{{ countFor(t.value) }}</span>
          </v-tab>
        </v-tabs>

        <div class="toolbar-right">
          <v-select
            v-model="difficultyFilter"
            :items="difficultyFilterOptions"
            prepend-inner-icon="mdi-speedometer"
            outlined
            dense
            hide-details
            class="dark-field difficulty-field"
          />

          <v-text-field
            v-model="search"
            placeholder="Search questions"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            hide-details
            clearable
            class="dark-field search-field"
          />
        </div>
      </div>

      <div v-if="visibleQuestions.length === 0" class="empty-panel">
        <v-icon size="40" color="#475569">
          mdi-filter-off-outline
        </v-icon>
        <div class="empty-title">
          No questions to show
        </div>
        <p class="empty-text mb-0">
          Nothing matches the current tab and filters.
        </p>
        <v-btn small text class="cancel-btn mt-2" @click="clearFilters">
          Clear filters
        </v-btn>
      </div>

      <!-- ============ QUESTION CARDS ============ -->
      <v-card
        v-for="question in visibleQuestions"
        :key="question.id"
        class="question-card mb-4"
        :class="`is-${question.review_status || 'draft'}`"
        flat
      >
        <div class="card-top">
          <div class="d-flex align-center flex-wrap">
            <span class="status-pill mr-3" :class="statusClass(question.review_status)">
              {{ statusLabel(question.review_status) }}
            </span>
            <span class="difficulty mr-3" :class="difficultyClass(question.difficulty)">
              <span class="dot" />
              {{ capitalize(question.difficulty) }}
            </span>
            <span v-if="question.quiz_language" class="meta-text">
              {{ mediumLabel(question.quiz_language) }}
            </span>
          </div>
          <span class="meta-text">ID {{ question.id }}</span>
        </div>

        <div class="question-body">
          <div class="question-title">
            <span class="q-index">Q{{ questionNumber(question) }}</span>
            <span>{{ question.question_text }}</span>
          </div>

          <!-- Options: 2 columns on desktop, 1 on mobile -->
          <div class="options-grid">
            <div
              v-for="option in sortedOptions(question)"
              :key="option.id || option.option_key"
              class="option-item"
              :class="{ 'option-item--correct': option.option_key === question.correct_answer }"
            >
              <span class="option-key">{{ option.option_key }}</span>
              <span class="option-text">{{ option.option_text }}</span>
              <span
                v-if="option.option_key === question.correct_answer"
                class="correct-tag"
              >
                <v-icon size="16" color="#34D399">mdi-check-circle</v-icon>
                Correct
              </span>
            </div>
          </div>

          <div v-if="question.explanation" class="note-box">
            <div class="note-label">
              Explanation
            </div>
            <p class="note-text">
              {{ question.explanation }}
            </p>
          </div>

          <div
            v-if="question.review_status === 'rejected' && question.rejection_reason"
            class="note-box note-box--danger"
          >
            <div class="note-label">
              Rejection reason
            </div>
            <p class="note-text">
              {{ question.rejection_reason }}
            </p>
          </div>
        </div>

        <div class="card-actions">
          <v-btn small text class="edit-btn" @click="openEditDialog(question)">
            <v-icon small left>
              mdi-pencil-outline
            </v-icon>
            Edit
          </v-btn>

          <v-spacer />

          <v-btn
            v-if="question.review_status === 'rejected' || !question.review_status"
            small
            depressed
            class="submit-confirm-btn"
            @click="openSubmitDialog(question)"
          >
            <v-icon small left>
              mdi-send-outline
            </v-icon>
            Send for review
          </v-btn>

          <v-btn
            v-if="question.review_status !== 'rejected'"
            small
            outlined
            class="reject-outline-btn"
            @click="openRejectDialog(question)"
          >
            <v-icon small left>
              mdi-close
            </v-icon>
            Reject
          </v-btn>

          <!-- One-click Approve (no confirmation dialog) -->
          <v-btn
            v-if="question.review_status !== 'approved'"
            small
            depressed
            class="approve-confirm-btn"
            :loading="processing && approveTarget && approveTarget.id === question.id"
            :disabled="processing"
            @click="confirmApprove(question)"
          >
            <v-icon small left>
              mdi-check
            </v-icon>
            Approve
          </v-btn>
        </div>
      </v-card>
    </template>

    <!-- ============ REJECT ============ -->
    <v-dialog v-model="rejectDialog" max-width="560" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Reject this question
        </v-card-title>
        <v-card-text class="dialog-body">
          <div class="quote">
            “{{ truncate(rejectTarget && rejectTarget.question_text, 140) }}”
          </div>
          <v-textarea
            v-model="rejectReason"
            label="Why is it being rejected?"
            placeholder="Tell the author what needs fixing"
            outlined
            dense
            rows="3"
            autofocus
            class="dark-field mt-4"
          />
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="processing" @click="closeRejectDialog">
            Cancel
          </v-btn>
          <v-btn
            class="reject-confirm-btn"
            :loading="processing"
            :disabled="processing"
            @click="confirmReject"
          >
            Reject question
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ SEND FOR REVIEW ============ -->
    <v-dialog v-model="submitDialog" max-width="520" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Send for review
        </v-card-title>
        <v-card-text class="dialog-body">
          <div class="quote">
            “{{ truncate(submitTarget && submitTarget.question_text, 140) }}”
          </div>
          <p class="mt-4 mb-0">
            This question will go back to the pending review list.
          </p>
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="processing" @click="submitDialog = false">
            Cancel
          </v-btn>
          <v-btn
            class="submit-confirm-btn"
            :loading="processing"
            :disabled="processing"
            @click="confirmSubmit"
          >
            Send for review
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ EDIT ============ -->
    <v-dialog v-model="editDialog" max-width="820" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            Edit question
            <div class="dialog-sub">
              Saving sends this question back for review.
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeEditDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body edit-body">
          <section class="form-section">
            <h3 class="section-title">
              Question
            </h3>

            <v-textarea
              v-model="editForm.question_text"
              label="Question text"
              outlined
              dense
              rows="3"
              auto-grow
              class="dark-field mt-3"
            />

            <v-row dense>
              <v-col cols="12" md="6">
                <v-select
                  v-model="editForm.medium"
                  :items="mediumOptions"
                  item-text="text"
                  item-value="value"
                  label="Medium"
                  outlined
                  dense
                  class="dark-field"
                />
              </v-col>
              <v-col cols="12" md="6">
                <v-select
                  v-model="editForm.difficulty"
                  :items="difficultyOptions"
                  item-text="text"
                  item-value="value"
                  label="Difficulty"
                  outlined
                  dense
                  class="dark-field"
                />
              </v-col>
            </v-row>
          </section>

          <section class="form-section">
            <h3 class="section-title">
              Answer options
            </h3>
            <p class="section-hint">
              Click a letter to mark it as the correct answer.
            </p>

            <div
              v-for="(option, index) in editForm.options"
              :key="option.id || index"
              class="edit-option"
            >
              <button
                type="button"
                class="option-key option-key--button"
                :class="{ 'option-key--correct': option.option_key === editForm.correct_answer }"
                :aria-pressed="option.option_key === editForm.correct_answer"
                :aria-label="`Mark option ${option.option_key} as correct`"
                @click="editForm.correct_answer = option.option_key"
              >
                {{ option.option_key }}
              </button>

              <v-text-field
                v-model="option.option_text"
                outlined
                dense
                hide-details
                :label="`Option ${option.option_key}`"
                class="dark-field"
              />

              <span
                v-if="option.option_key === editForm.correct_answer"
                class="correct-tag"
              >
                Correct
              </span>
            </div>
          </section>

          <section class="form-section">
            <h3 class="section-title">
              Explanation
            </h3>

            <v-textarea
              v-model="editForm.explanation"
              label="Explanation (optional)"
              outlined
              dense
              rows="3"
              auto-grow
              class="dark-field mt-3"
            />
          </section>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="saving" @click="closeEditDialog">
            Cancel
          </v-btn>
          <v-btn class="save-btn" :loading="saving" :disabled="saving" @click="saveEdit">
            Save changes
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Non-blocking notification snackbar -->
    <v-snackbar
      v-model="snackbar"
      :color="snackbarColor"
      timeout="3000"
      top
      right
    >
      {{ snackbarMessage }}

      <template v-slot:action="{ attrs }">
        <v-btn
          text
          v-bind="attrs"
          @click="snackbar = false"
        >
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<script>
export default {
  middleware: 'auth',

  data () {
    return {
      loading: false,
      refreshing: false,
      processing: false,
      saving: false,
      questions: [],

      search: '',
      difficultyFilter: 'all',
      difficultyFilterOptions: [
        { text: 'All difficulties', value: 'all' },
        { text: 'Easy', value: 'easy' },
        { text: 'Medium', value: 'medium' },
        { text: 'Hard', value: 'hard' }
      ],

      statusTab: 0,
      statusTabs: [
        { label: 'All', value: null },
        { label: 'Pending review', value: 'pending_review' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' }
      ],

      approveDialog: false,
      rejectDialog: false,
      submitDialog: false,
      editDialog: false,
      approveTarget: null,
      rejectTarget: null,
      submitTarget: null,
      rejectReason: '',

      // Snackbar state (replaces blocking alert())
      snackbar: false,
      snackbarMessage: '',
      snackbarColor: 'success',

      editForm: {
        id: null,
        question_text: '',
        correct_answer: '',
        medium: 'si',
        difficulty: 'medium',
        explanation: '',
        options: []
      },

      mediumOptions: [
        { text: 'Sinhala Medium', value: 'si' },
        { text: 'English Medium', value: 'en' },
        { text: 'Tamil Medium', value: 'ta' }
      ],
      difficultyOptions: [
        { text: 'Easy', value: 'easy' },
        { text: 'Medium', value: 'medium' },
        { text: 'Hard', value: 'hard' }
      ]
    }
  },

  computed: {
    visibleQuestions () {
      const status = this.statusTabs[this.statusTab].value
      const q = String(this.search || '').toLowerCase().trim()

      return this.questions.filter((question) => {
        if (status && question.review_status !== status) {
          return false
        }

        if (
          this.difficultyFilter !== 'all' &&
          String(question.difficulty || '').toLowerCase() !== this.difficultyFilter
        ) {
          return false
        }

        if (q) {
          const haystack = [
            question.question_text,
            question.explanation,
            ...(question.options || []).map(o => o.option_text)
          ]

          return haystack.some(v => String(v || '').toLowerCase().includes(q))
        }

        return true
      })
    },

    approvedPercent () {
      if (!this.questions.length) {
        return 0
      }

      return Math.round((this.countFor('approved') / this.questions.length) * 100)
    }
  },

  mounted () {
    this.loadQuestions()
  },

  methods: {
    notify (type, message) {
      this.snackbarMessage = message
      this.snackbarColor = type === 'error' ? 'error' : 'success'
      this.snackbar = true
    },

    clearFilters () {
      this.statusTab = 0
      this.difficultyFilter = 'all'
      this.search = ''
    },

    async loadQuestions (silent = false) {
      if (silent) {
        this.refreshing = true
      } else {
        this.loading = true
      }

      try {
        const { data } = await this.$axios.get(
          `/admin/materials/${this.$route.params.id}/questions`
        )
        this.questions = data.data || []
      } catch (error) {
        console.error('Failed to load generated questions:', error)
        this.notify('error', 'Failed to load generated questions')
      } finally {
        this.loading = false
        this.refreshing = false
      }
    },

    /* ------------------------------ Review workflow ------------------------------ */
    /* Approve is now one-click: no dialog, no alert. */

    async confirmApprove (question) {
      if (!question || this.processing) {
        return
      }

      this.processing = true
      this.approveTarget = question

      try {
        const response = await this.$axios.post(
          `/admin/questions/${question.id}/approve`
        )

        if (!response.data.success) {
          throw new Error('Failed to approve question')
        }

        this.notify(
          'success',
          response.data.message || 'Question approved successfully'
        )

        await this.loadQuestions(true)
      } catch (error) {
        console.error('Failed to approve question:', error)
        this.notify(
          'error',
          error.response?.data?.message || 'Failed to approve question'
        )
      } finally {
        this.processing = false
        this.approveTarget = null
      }
    },

    openRejectDialog (question) {
      this.rejectTarget = question
      this.rejectReason = ''
      this.rejectDialog = true
    },

    closeRejectDialog () {
      this.rejectDialog = false
      this.rejectTarget = null
      this.rejectReason = ''
    },

    async confirmReject () {
      if (!this.rejectTarget) { return }

      const reason = (this.rejectReason || '').trim()
      if (!reason) { return this.notify('error', 'Add a reason so the author knows what to fix') }

      this.processing = true
      try {
        const response = await this.$axios.post(
          `/admin/questions/${this.rejectTarget.id}/reject`,
          { rejection_reason: reason }
        )
        if (!response.data.success) { throw new Error('Failed') }

        this.notify('success', response.data.message || 'Question rejected')
        this.closeRejectDialog()
        await this.loadQuestions(true)
      } catch (error) {
        console.error('Failed to reject question:', error)
        this.notify('error', error.response?.data?.message || 'Failed to reject question')
      } finally {
        this.processing = false
      }
    },

    openSubmitDialog (question) {
      this.submitTarget = question
      this.submitDialog = true
    },

    async confirmSubmit () {
      if (!this.submitTarget) { return }
      this.processing = true
      try {
        const response = await this.$axios.post(`/admin/questions/${this.submitTarget.id}/submit-for-review`)
        if (!response.data.success) { throw new Error('Failed') }

        this.notify('success', response.data.message || 'Question sent for review')
        this.submitDialog = false
        this.submitTarget = null
        await this.loadQuestions(true)
      } catch (error) {
        console.error('Failed to submit for review:', error)
        this.notify('error', error.response?.data?.message || 'Failed to send for review')
      } finally {
        this.processing = false
      }
    },

    /* ----------------------------------- Edit ----------------------------------- */

    openEditDialog (question) {
      // Deep copy so changes don't touch the card until saved
      const options = JSON.parse(JSON.stringify(this.sortedOptions(question)))

      this.editForm = {
        id: question.id,
        question_text: question.question_text || '',
        correct_answer: question.correct_answer || '',
        medium: question.quiz_language || 'si',
        difficulty: question.difficulty || 'medium',
        explanation: question.explanation || '',
        options
      }
      this.editDialog = true
    },

    closeEditDialog () {
      this.editDialog = false
      this.editForm = {
        id: null,
        question_text: '',
        correct_answer: '',
        medium: 'si',
        difficulty: 'medium',
        explanation: '',
        options: []
      }
    },

    async saveEdit () {
      const f = this.editForm

      if (!f.question_text || !f.question_text.trim()) { return this.notify('error', 'Question text is required') }
      if (!f.correct_answer) { return this.notify('error', 'Correct answer is required') }
      if (f.options.length === 0) { return this.notify('error', 'Options are required') }
      if (f.options.some(o => !o.option_text || !o.option_text.trim())) {
        return this.notify('error', 'All options must have text')
      }

      this.saving = true
      try {
        const response = await this.$axios.put(`/admin/questions/${f.id}`, {
          question_text: f.question_text,
          correct_answer: f.correct_answer,
          quiz_language: f.medium,
          difficulty: f.difficulty,
          explanation: f.explanation || null,
          options: f.options.map(o => ({ id: o.id, option_text: o.option_text }))
        })
        if (!response.data.success) { throw new Error('Failed') }

        // Edited questions must be reviewed again
        try {
          await this.$axios.post(`/admin/questions/${f.id}/submit-for-review`)
        } catch (e) {
          console.warn('Auto submit-for-review after edit failed:', e?.response?.data?.message || e.message)
        }

        this.notify('success', response.data.message || 'Question updated and sent for review')
        this.closeEditDialog()
        await this.loadQuestions(true)
      } catch (error) {
        console.error('Failed to update question:', error)
        this.notify('error', error.response?.data?.message || 'Failed to update question')
      } finally {
        this.saving = false
      }
    },

    /* ---------------------------------- Helpers ---------------------------------- */

    countFor (status) {
      if (!status) { return this.questions.length }
      return this.questions.filter(q => q.review_status === status).length
    },

    // Keep the original numbering (Q1, Q2...) even when a tab filters the list
    questionNumber (question) {
      return this.questions.findIndex(q => q.id === question.id) + 1
    },

    sortedOptions (question) {
      return [...(question.options || [])].sort((a, b) => a.option_key.localeCompare(b.option_key))
    },

    mediumLabel (value) {
      const m = this.mediumOptions.find(o => o.value === value)
      return m ? m.text : value
    },

    capitalize (text) {
      return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'N/A'
    },

    truncate (text, length) {
      if (!text) { return '' }
      return text.length <= length ? text : text.substring(0, length) + '...'
    },

    difficultyClass (difficulty) {
      switch (difficulty && difficulty.toLowerCase()) {
        case 'easy': return 'diff-easy'
        case 'medium': return 'diff-medium'
        case 'hard': return 'diff-hard'
        default: return ''
      }
    },

    statusLabel (status) {
      const labels = { pending_review: 'Pending review', approved: 'Approved', rejected: 'Rejected' }
      return labels[status] || status || 'Draft'
    },

    statusClass (status) {
      switch (status) {
        case 'approved': return 'st-green'
        case 'rejected': return 'st-red'
        case 'pending_review': return 'st-amber'
        default: return 'st-neutral'
      }
    }
  }
}
</script>

<style scoped>
/* ---------- Header ---------- */
.page-head { display: flex; align-items: flex-start; gap: 4px; flex-wrap: wrap; }
.back-btn {
  margin-top: 2px;
  background: rgba(148, 163, 184, 0.1) !important;
  color: #CBD5E1 !important;
}
.page-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle { color: #94A3B8; font-size: 14px; line-height: 1.5; margin: 6px 0 0; max-width: 560px; }
.refresh-btn {
  color: #22D3EE !important;
  border-color: rgba(34, 211, 238, 0.4) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}

.skeleton { background: rgba(255, 255, 255, 0.03) !important; border-radius: 14px; }

.empty-panel {
  display: flex;
  flex-direction: column;
  align-items: center;
  background: rgba(17, 25, 45, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
  padding: 44px 20px;
  text-align: center;
}
.empty-title { color: #E2E8F0; font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: #64748B; font-size: 13.5px; margin-top: 4px; max-width: 420px; }

/* ---------- Progress ---------- */
.progress-card {
  padding: 16px 20px;
  background: rgba(17, 25, 45, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
}
.progress-top { display: flex; align-items: flex-end; justify-content: space-between; margin-bottom: 12px; }
.progress-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 16px; }
.progress-sub { color: #94A3B8; font-size: 13px; margin-top: 2px; }
.progress-percent { color: #34D399; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; font-size: 22px; }

/* ---------- Toolbar ---------- */
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}
.status-tabs { flex: 1 1 420px; min-width: 0; }
.status-tabs ::v-deep .v-tabs-bar,
.status-tabs ::v-deep .v-tabs-bar__content { background: transparent !important; }
.status-tabs ::v-deep .v-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  font-size: 14px;
  color: #94A3B8 !important;
}
.status-tabs ::v-deep .v-tab--active { color: #22D3EE !important; }
.tab-count {
  margin-left: 8px;
  padding: 1px 8px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  color: #CBD5E1;
  font-size: 11.5px;
}
.status-tabs ::v-deep .v-tab--active .tab-count { background: rgba(34, 211, 238, 0.16); color: #22D3EE; }
.toolbar-right { display: flex; gap: 10px; flex: 0 1 460px; padding-bottom: 8px; flex-wrap: wrap; }
.difficulty-field { flex: 0 0 170px; }
.search-field { flex: 1 1 200px; min-width: 180px; }

/* ---------- Question card ---------- */
.question-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-left: 3px solid rgba(148, 163, 184, 0.3);
  border-radius: 14px;
  overflow: hidden;
}
.question-card.is-approved { border-left-color: #34D399; }
.question-card.is-rejected { border-left-color: #F87171; }
.question-card.is-pending_review { border-left-color: #F59E0B; }

.card-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 20px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
}
.meta-text { color: #64748B; font-size: 12.5px; }

.status-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
}
.st-green   { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.st-amber   { background: rgba(245, 158, 11, 0.16); color: #FBBF24; }
.st-red     { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.st-neutral { background: rgba(148, 163, 184, 0.14); color: #CBD5E1; }

.difficulty { display: inline-flex; align-items: center; gap: 6px; color: #CBD5E1; font-size: 13px; }
.difficulty .dot { width: 8px; height: 8px; border-radius: 50%; background: #64748B; }
.diff-easy .dot { background: #34D399; }
.diff-medium .dot { background: #F59E0B; }
.diff-hard .dot { background: #F87171; }

.question-body { padding: 18px 20px 6px; }
.question-title {
  display: flex;
  align-items: flex-start;
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 15.5px;
  line-height: 1.55;
  margin-bottom: 16px;
}
.q-index {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 32px;
  height: 24px;
  padding: 0 8px;
  margin: 2px 10px 0 0;
  border-radius: 6px;
  background: rgba(34, 211, 238, 0.14);
  color: #22D3EE;
  font-size: 12px;
  font-weight: 700;
  flex: 0 0 auto;
}

.options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
@media (max-width: 760px) { .options-grid { grid-template-columns: 1fr; } }
.option-item {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 10px;
  color: #CBD5E1;
  font-size: 14px;
}
.option-item--correct {
  border-color: rgba(52, 211, 153, 0.55);
  background: rgba(52, 211, 153, 0.08);
  color: #F1F5F9;
}
.option-text { flex: 1; }
.option-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.16);
  color: #E2E8F0;
  font-size: 12.5px;
  font-weight: 700;
}
.option-item--correct .option-key,
.option-key--correct { background: #34D399; color: #0B1120; }
.correct-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  color: #34D399;
  font-size: 12px;
  font-weight: 700;
  white-space: nowrap;
}

.note-box { margin-top: 14px; padding: 12px 14px; border-radius: 10px; background: rgba(148, 163, 184, 0.06); }
.note-box--danger { background: rgba(248, 113, 113, 0.08); }
.note-label { color: #94A3B8; font-size: 12.5px; font-weight: 600; margin-bottom: 4px; }
.note-box--danger .note-label { color: #F87171; }
.note-text { color: #CBD5E1; font-size: 13.5px; line-height: 1.55; margin: 0; }

.card-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
  margin-top: 14px;
  padding: 12px 20px;
  border-top: 1px solid rgba(148, 163, 184, 0.1);
}

/* ---------- Buttons ---------- */
.edit-btn { color: #FBBF24 !important; text-transform: none; letter-spacing: 0; font-weight: 600; }
.reject-outline-btn {
  color: #F87171 !important;
  border-color: rgba(248, 113, 113, 0.5) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.approve-confirm-btn { background: #34D399 !important; color: #0B1120 !important; font-weight: 700; text-transform: none; letter-spacing: 0; }
.reject-confirm-btn { background: #F87171 !important; color: #0B1120 !important; font-weight: 700; text-transform: none; letter-spacing: 0; }
.submit-confirm-btn { background: #22D3EE !important; color: #0B1120 !important; font-weight: 700; text-transform: none; letter-spacing: 0; }
.save-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  text-transform: none;
  letter-spacing: 0;
}
.cancel-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }

/* ---------- Dialogs & fields ---------- */
.dialog-card {
  background: #0F1729 !important;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 14px;
}
.dialog-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  padding: 20px 24px 8px !important;
}
.dialog-sub {
  color: #94A3B8;
  font-family: 'Roboto', sans-serif;
  font-weight: 400;
  font-size: 13.5px;
  margin-top: 4px;
}
.dialog-body { padding: 8px 24px !important; color: #CBD5E1; }
.edit-body { max-height: 68vh; }
.dialog-actions { border-top: 1px solid rgba(148, 163, 184, 0.1); padding: 12px 24px !important; }

.quote {
  padding: 12px 14px;
  border-left: 3px solid rgba(148, 163, 184, 0.35);
  background: rgba(148, 163, 184, 0.06);
  border-radius: 0 8px 8px 0;
  color: #F1F5F9;
  font-size: 14px;
  line-height: 1.55;
}

.form-section {
  padding: 14px 0 6px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  margin-bottom: 8px;
}
.form-section:last-child { border-bottom: 0; }
.section-title { color: #F1F5F9; font-size: 15px; font-weight: 600; margin: 0; }
.section-hint { color: #94A3B8; font-size: 13px; margin: 2px 0 14px; }

.edit-option { display: flex; align-items: center; gap: 12px; margin-bottom: 12px; }
.edit-option .dark-field { flex: 1; }
.option-key--button { border: 0; cursor: pointer; font-family: inherit; }
.option-key--button:hover { background: rgba(52, 211, 153, 0.35); }
.option-key--button:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

.dark-field ::v-deep .v-input__control .v-input__slot {
  background: rgba(255, 255, 255, 0.03) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: rgba(148, 163, 184, 0.25) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection { color: #F1F5F9 !important; }
.dark-field ::v-deep .v-label { color: #94A3B8 !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: #22D3EE !important; }
.dark-field ::v-deep .v-icon { color: #64748B !important; }

::v-deep .v-menu__content .v-list { background: #0F1729 !important; }
::v-deep .v-menu__content .v-list-item__title { color: #E2E8F0 !important; }
::v-deep .v-menu__content .v-list-item--active { background: rgba(34, 211, 238, 0.12) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: rgba(255, 255, 255, 0.05) !important; }
</style>
