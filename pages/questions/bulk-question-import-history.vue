<template>
  <div class="import-history-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <div class="page-eyebrow">
          CONTENT MANAGEMENT
        </div>

        <h1 class="page-title">
          Import history
        </h1>

        <p class="page-subtitle">
          Every Excel file you have uploaded for bulk question import, with its result. Open a batch to read its questions, or finish one that is still waiting.
        </p>
      </div>

      <div class="head-actions">
        <v-btn
          outlined
          class="ghost-btn"
          :loading="loading"
          :disabled="loading || importing"
          @click="loadHistory"
        >
          <v-icon left size="18">
            mdi-refresh
          </v-icon>
          Refresh
        </v-btn>

        <v-btn
          depressed
          class="primary-btn"
          :disabled="importing || pendingBatchId !== null"
          @click="$router.push('/questions/bulk-question-import')"
        >
          <v-icon left size="18">
            mdi-file-excel-outline
          </v-icon>
          New import
        </v-btn>
      </div>
    </div>

    <!-- Unverified import -->
    <v-alert
      v-if="pendingBatchId !== null && !resumeDialog"
      type="warning"
      text
      dense
      border="left"
      class="mb-5"
    >
      <div class="d-flex align-center flex-wrap">
        <span>
          An import could not be verified. Retry it before doing anything else.
        </span>
        <v-spacer />
        <v-btn small text color="warning" @click="reopenPending">
          Retry now
        </v-btn>
      </div>
    </v-alert>

    <!-- ============ STATISTICS ============ -->
    <div class="stats-grid mb-6">
      <div
        v-for="tile in statisticsTiles"
        :key="tile.label"
        class="stat-card"
        :class="tile.cls"
      >
        <div class="stat-top">
          <div class="stat-label">
            {{ tile.label }}
          </div>

          <div class="stat-icon">
            <v-icon size="20">
              {{ tile.icon }}
            </v-icon>
          </div>
        </div>

        <div class="stat-value">
          {{ loading && !hasLoaded ? '—' : tile.value }}
        </div>

        <div class="stat-description">
          {{ tile.description }}
        </div>
      </div>
    </div>

    <!-- ============ IMPORT RECORDS ============ -->
    <v-card class="panel-card" flat>
      <div class="card-head">
        <div class="card-icon tone-cyan">
          <v-icon size="22">
            mdi-history
          </v-icon>
        </div>

        <div>
          <div class="card-title">
            Import records
          </div>

          <div class="card-sub">
            Uploaded Excel files and what happened to them.
          </div>
        </div>

        <v-spacer />

        <div class="record-count">
          {{ totalRecords }} {{ totalRecords === 1 ? 'record' : 'records' }}
        </div>
      </div>

      <!-- ============ FILTERS ============ -->
      <v-card-text class="filter-section">
        <v-row dense>
          <v-col cols="12" md="4">
            <v-text-field
              v-model="filters.search"
              label="Search imports"
              placeholder="File name, quiz title or batch ID"
              prepend-inner-icon="mdi-magnify"
              outlined
              dense
              clearable
              hide-details
              class="dark-field"
              :disabled="importing"
              @keyup.enter="applyFilters"
            />
          </v-col>

          <v-col cols="12" sm="6" md="2">
            <v-select
              v-model="filters.status"
              :items="statusOptions"
              item-text="text"
              item-value="value"
              label="Status"
              outlined
              dense
              clearable
              hide-details
              class="dark-field"
              :disabled="importing"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-autocomplete
              v-model="filters.grade_id"
              :items="grades"
              item-text="name"
              item-value="id"
              label="Grade"
              outlined
              dense
              clearable
              hide-details
              class="dark-field"
              :loading="loadingGrades"
              :disabled="importing"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-select
              v-model="filters.medium"
              :items="mediumOptions"
              item-text="text"
              item-value="value"
              label="Medium"
              outlined
              dense
              clearable
              hide-details
              class="dark-field"
              :disabled="importing"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-text-field
              v-model="filters.date_from"
              label="From date"
              type="date"
              outlined
              dense
              clearable
              hide-details
              class="dark-field"
              :disabled="importing"
            />
          </v-col>

          <v-col cols="12" sm="6" md="3">
            <v-text-field
              v-model="filters.date_to"
              label="To date"
              type="date"
              outlined
              dense
              clearable
              hide-details
              class="dark-field"
              :disabled="importing"
            />
          </v-col>

          <v-col
            cols="12"
            md="6"
            class="d-flex align-center justify-end flex-wrap"
          >
            <span v-if="filtersDirty" class="dirty-hint mr-3">
              <v-icon size="15">mdi-information-outline</v-icon>
              Filters changed. Press Apply to update the list.
            </span>

            <v-btn
              text
              class="reset-btn mr-2"
              :disabled="loading || importing"
              @click="resetFilters"
            >
              <v-icon left size="18">
                mdi-filter-remove-outline
              </v-icon>
              Reset
            </v-btn>

            <v-btn
              depressed
              class="primary-btn"
              :class="{ 'is-dirty': filtersDirty }"
              :loading="loading"
              :disabled="importing"
              @click="applyFilters"
            >
              <v-icon left size="18">
                mdi-filter-outline
              </v-icon>
              Apply filters
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>

      <v-divider class="divider" />

      <!-- ============ API ERROR ============ -->
      <v-alert
        v-if="historyError"
        type="error"
        text
        dense
        class="ma-4"
      >
        <div class="d-flex align-center flex-wrap">
          <span>{{ historyError }}</span>
          <v-spacer />
          <v-btn
            small
            text
            color="error"
            :disabled="loading"
            @click="loadHistory"
          >
            Retry
          </v-btn>
        </div>
      </v-alert>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="batches"
        :loading="loading"
        :options.sync="tableOptions"
        :server-items-length="totalRecords"
        :footer-props="{
          'items-per-page-options': [10, 20, 50, 100],
          'items-per-page-text': 'Imports per page'
        }"
        item-key="batch_id"
        class="history-table"
        disable-sort
      >
        <!-- File information -->
        <template v-slot:item.file_name="{ item }">
          <div class="file-cell">
            <div class="excel-icon">
              <v-icon size="22">
                mdi-file-excel-outline
              </v-icon>
            </div>

            <div class="file-content">
              <div class="file-name">
                {{ item.file_name || 'Unknown file' }}
              </div>

              <div class="cell-sub">
                Batch #{{ item.id }}
              </div>
            </div>
          </div>
        </template>

        <!-- Quiz information -->
        <template v-slot:item.quiz="{ item }">
          <div class="quiz-cell">
            <div class="quiz-name">
              {{ quizOf(item).title || 'Untitled quiz' }}
            </div>

            <div v-if="quizOf(item).topic" class="cell-sub">
              {{ quizOf(item).topic }}
            </div>

            <span
              class="type-tag"
              :class="item.quiz_type === 'government'
                ? 'type-government'
                : 'type-school'"
            >
              {{ item.quiz_type === 'government'
                ? 'Government exam'
                : 'School quiz' }}
            </span>
          </div>
        </template>

        <!-- Grade and subject -->
        <template v-slot:item.classification="{ item }">
          <div class="classification-cell">
            <div class="grade-name">
              {{ getGradeName(item) }}
            </div>

            <div class="subject-name">
              {{ getSubjectName(item) }}
            </div>

            <div v-if="getLessonName(item)" class="cell-sub">
              {{ getLessonName(item) }}
            </div>

            <div v-if="quizOf(item).al_stream" class="cell-sub">
              {{ formatStream(quizOf(item).al_stream) }}
            </div>
          </div>
        </template>

        <!-- Medium -->
        <template v-slot:item.medium="{ item }">
          <span
            class="medium-tag"
            :class="mediumClass(quizOf(item).medium)"
          >
            {{ quizOf(item).medium_name || '—' }}
          </span>
        </template>

        <!-- Question counts -->
        <template v-slot:item.summary="{ item }">
          <div class="question-counts">
            <div class="total-count">
              {{ summaryOf(item).total_rows }} rows
            </div>

            <div class="count-row">
              <span class="valid-count">
                <v-icon size="13">
                  mdi-check-circle-outline
                </v-icon>
                {{ summaryOf(item).valid_rows }} valid
              </span>

              <span class="invalid-count">
                <v-icon size="13">
                  mdi-close-circle-outline
                </v-icon>
                {{ summaryOf(item).invalid_rows }} invalid
              </span>
            </div>

            <!-- Questions with images -->
            <div
              v-if="summaryOf(item).questions_with_images > 0"
              class="image-count mt-1"
            >
              <v-icon size="15">
                mdi-image-multiple-outline
              </v-icon>

              {{ summaryOf(item).questions_with_images }}
              with images
            </div>

            <div
              v-if="item.status === 'confirmed'"
              class="imported-count"
            >
              {{ summaryOf(item).imported_questions }} imported
            </div>
          </div>
        </template>

        <!-- Import status -->
        <template v-slot:item.status="{ item }">
          <div class="status-cell">
            <span
              class="status-tag"
              :class="statusClass(effectiveStatus(item))"
            >
              <v-icon size="14">
                {{ statusIcon(effectiveStatus(item)) }}
              </v-icon>

              {{ statusLabel(effectiveStatus(item)) }}
            </span>

            <div
              v-if="effectiveStatus(item) === 'previewed'"
              class="cell-sub mt-1"
            >
              {{ expiryLabel(item.expires_at) }}
            </div>

            <div
              v-if="item.status === 'confirmed'"
              class="cell-sub mt-1"
            >
              {{ formatDate(item.confirmed_at) }}
            </div>
          </div>
        </template>

        <!-- Uploaded user -->
        <template v-slot:item.uploaded_by="{ item }">
          <div class="uploader-cell">
            <span class="user-avatar">{{ getUserInitial(item) }}</span>

            <div>
              <div class="uploader-name">
                {{ item.uploaded_by
                  ? item.uploaded_by.name
                  : 'Unknown user' }}
              </div>

              <div class="cell-sub">
                {{ formatDate(item.created_at) }}
              </div>
            </div>
          </div>
        </template>

        <!-- Manual quiz -->
        <template v-slot:item.manual_quiz="{ item }">
          <div v-if="item.manual_quiz">
            <div class="quiz-id">
              #{{ item.manual_quiz.id }}
            </div>

            <span
              class="quiz-state"
              :class="item.manual_quiz.is_active
                ? 'quiz-active'
                : 'quiz-inactive'"
            >
              {{ item.manual_quiz.is_active ? 'Active' : 'Inactive' }}
            </span>
          </div>

          <span v-else class="cell-sub">
            —
          </span>
        </template>

        <!-- Actions -->
        <template v-slot:item.actions="{ item }">
          <div class="table-actions">
            <v-tooltip top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="action-btn view-btn"
                  aria-label="View details"
                  v-bind="attrs"
                  :disabled="importing || pendingBatchId !== null"
                  v-on="on"
                  @click="viewDetails(item)"
                >
                  <v-icon size="19">
                    mdi-eye-outline
                  </v-icon>
                </v-btn>
              </template>

              <span>View details</span>
            </v-tooltip>

            <v-tooltip v-if="item.can_view_quiz" top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="action-btn quiz-btn"
                  aria-label="View manual quiz"
                  v-bind="attrs"
                  :disabled="importing || pendingBatchId !== null"
                  v-on="on"
                  @click="viewQuiz(item)"
                >
                  <v-icon size="19">
                    mdi-file-document-outline
                  </v-icon>
                </v-btn>
              </template>

              <span>View manual quiz</span>
            </v-tooltip>

            <v-tooltip v-if="canResumeBatch(item)" top>
              <template v-slot:activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="action-btn resume-btn"
                  aria-label="Resume import"
                  v-bind="attrs"
                  :disabled="importing || pendingBatchId !== null"
                  v-on="on"
                  @click="openResumeDialog(item)"
                >
                  <v-icon size="19">
                    mdi-play-circle-outline
                  </v-icon>
                </v-btn>
              </template>

              <span>Resume import</span>
            </v-tooltip>
          </div>
        </template>

        <!-- Empty state -->
        <template v-slot:no-data>
          <div class="empty-state">
            <div class="empty-icon">
              <v-icon size="42">
                mdi-file-search-outline
              </v-icon>
            </div>

            <div class="empty-title">
              No import records found
            </div>

            <div class="empty-description">
              Try changing your filters, or upload a new Excel file.
            </div>

            <div class="empty-actions">
              <v-btn outlined class="ghost-btn" @click="resetFilters">
                Clear filters
              </v-btn>

              <v-btn
                depressed
                class="primary-btn"
                @click="$router.push('/questions/bulk-question-import')"
              >
                New import
              </v-btn>
            </div>
          </div>
        </template>

        <template v-slot:loading>
          <v-skeleton-loader type="table-tbody" class="pa-4" />
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ BATCH DETAILS DIALOG ============ -->
    <v-dialog
      v-model="detailsDialog"
      max-width="1050"
      scrollable
      :persistent="importing || pendingBatchId !== null"
    >
      <v-card class="dialog-card">
        <div class="dialog-header">
          <div class="dialog-header-icon">
            <v-icon size="24">
              mdi-file-document-outline
            </v-icon>
          </div>

          <div class="dialog-header-content">
            <div class="dialog-title">
              Import batch details
            </div>

            <div class="dialog-subtitle">
              {{ selectedBatch
                ? selectedBatch.file_name
                : 'Review import information' }}
            </div>
          </div>

          <v-btn
            icon
            aria-label="Close"
            :disabled="importing || pendingBatchId !== null"
            @click="detailsDialog = false"
          >
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </div>

        <v-divider class="divider" />

        <v-card-text class="dialog-content">
          <!-- Details loading -->
          <div v-if="loadingDetails" class="details-loading">
            <v-skeleton-loader type="heading, paragraph, table-tbody" />
          </div>

          <!-- Details error -->
          <v-alert
            v-else-if="detailsError"
            type="error"
            text
            dense
          >
            <div class="d-flex align-center flex-wrap">
              <span>{{ detailsError }}</span>
              <v-spacer />
              <v-btn
                v-if="selectedBatch"
                text
                small
                color="error"
                @click="viewDetails(selectedBatch)"
              >
                Retry
              </v-btn>
            </div>
          </v-alert>

          <div v-else-if="batchDetails">
            <!-- Batch status -->
            <div class="detail-status-row">
              <span
                class="status-tag"
                :class="statusClass(effectiveStatus(batchDetails))"
              >
                <v-icon size="15">
                  {{ statusIcon(effectiveStatus(batchDetails)) }}
                </v-icon>

                {{ statusLabel(effectiveStatus(batchDetails)) }}
              </span>

              <span class="batch-reference">
                Batch #{{ batchDetails.id }}
              </span>
            </div>

            <!-- Quiz information -->
            <div class="section-heading">
              <v-icon size="18">
                mdi-information-outline
              </v-icon>

              Quiz information
            </div>

            <div class="details-info-grid mb-5">
              <div
                v-for="info in detailInfoItems"
                :key="info.label"
                class="detail-info-item"
              >
                <div class="detail-info-label">
                  {{ info.label }}
                </div>

                <div class="detail-info-value">
                  {{ info.value }}
                </div>
              </div>
            </div>

            <!-- Batch statistics -->
            <div class="detail-stats-grid mb-5">
              <div
                v-for="tile in detailSummaryTiles"
                :key="tile.label"
                class="detail-stat"
                :class="tile.cls"
              >
                <div class="detail-stat-value">
                  {{ tile.value }}
                </div>

                <div class="detail-stat-label">
                  {{ tile.label }}
                </div>
              </div>
            </div>

            <!-- Import timestamps -->
            <div class="section-heading">
              <v-icon size="18">
                mdi-clock-outline
              </v-icon>

              Import timeline
            </div>

            <div class="timeline-grid mb-5">
              <div class="timeline-item">
                <div class="timeline-icon">
                  <v-icon size="19">
                    mdi-upload-outline
                  </v-icon>
                </div>

                <div>
                  <div class="timeline-label">
                    Uploaded
                  </div>

                  <div class="timeline-value">
                    {{ formatDateTime(batchDetails.created_at) }}
                  </div>
                </div>
              </div>

              <div class="timeline-item">
                <div class="timeline-icon">
                  <v-icon size="19">
                    mdi-clock-alert-outline
                  </v-icon>
                </div>

                <div>
                  <div class="timeline-label">
                    Preview expiry
                  </div>

                  <div class="timeline-value">
                    {{ formatDateTime(batchDetails.expires_at) }}
                  </div>
                </div>
              </div>

              <div class="timeline-item">
                <div class="timeline-icon">
                  <v-icon size="19">
                    mdi-check-circle-outline
                  </v-icon>
                </div>

                <div>
                  <div class="timeline-label">
                    Confirmed
                  </div>

                  <div class="timeline-value">
                    {{ formatDateTime(batchDetails.confirmed_at) }}
                  </div>
                </div>
              </div>
            </div>

            <!-- Expired notice -->
            <v-alert
              v-if="isBatchExpired(batchDetails)"
              type="warning"
              text
              dense
              class="mb-4"
            >
              This preview has expired. Upload the Excel file
              again to create a new import.
            </v-alert>

            <!-- ============ STORED QUESTIONS ============ -->
            <div class="questions-heading">
              <div class="section-heading mb-0">
                <v-icon size="19">
                  mdi-format-list-bulleted
                </v-icon>

                Stored questions
                ({{ storedQuestions.length }})
              </div>

              <v-spacer />

              <v-text-field
                v-model="questionSearch"
                placeholder="Search questions..."
                prepend-inner-icon="mdi-magnify"
                outlined
                dense
                clearable
                hide-details
                class="question-search dark-field"
              />
            </div>

            <div class="stored-question-note">
              These questions reflect the original import
              preview, not later quiz edits.
            </div>

            <!-- Question accordion -->
            <v-expansion-panels
              v-if="filteredQuestions.length"
              v-model="expandedQuestion"
              accordion
              flat
              class="question-panels"
            >
              <v-expansion-panel
                v-for="row in paginatedQuestions"
                :key="row.row_number"
                class="question-panel"
              >
                <v-expansion-panel-header>
                  <div class="question-panel-header">
                    <div class="question-meta">
                      <span class="row-number">
                        Excel row {{ row.row_number }}
                      </span>

                      <span
                        class="difficulty-tag"
                        :class="difficultyClass(row.data.difficulty)"
                      >
                        {{ capitalize(row.data.difficulty) }}
                      </span>

                      <!-- Image indicator -->
                      <span
                        v-if="hasQuestionImage(row)"
                        class="question-image-tag"
                      >
                        <v-icon size="14">
                          mdi-image-outline
                        </v-icon>

                        With image
                      </span>
                    </div>

                    <div class="question-text">
                      {{ row.data.question_text }}
                    </div>
                  </div>
                </v-expansion-panel-header>

                <v-expansion-panel-content>
                  <!-- ============ QUESTION IMAGE ============ -->
                  <div
                    v-if="hasQuestionImage(row)"
                    class="history-question-image mb-4"
                  >
                    <div class="history-image-header">
                      <div class="history-image-title">
                        <v-icon size="19">
                          mdi-image-outline
                        </v-icon>

                        Question image
                      </div>

                      <v-spacer />

                      <v-btn
                        icon
                        small
                        title="Refresh image preview"
                        aria-label="Refresh image preview"
                        :loading="refreshingImages"
                        :disabled="refreshingImages || importing"
                        @click.stop="refreshQuestionImages"
                      >
                        <v-icon size="19">
                          mdi-refresh
                        </v-icon>
                      </v-btn>

                      <v-btn
                        icon
                        small
                        title="View full image"
                        aria-label="View full image"
                        :disabled="!canViewQuestionImage(row)"
                        @click.stop="openQuestionImage(row)"
                      >
                        <v-icon size="19">
                          mdi-arrow-expand
                        </v-icon>
                      </v-btn>
                    </div>

                    <!-- Image preview -->
                    <div
                      v-if="canViewQuestionImage(row)"
                      class="history-image-container"
                    >
                      <v-img
                        :key="row.data.admin_preview_url"
                        :src="row.data.admin_preview_url"
                        max-height="280"
                        contain
                        class="history-preview-image"
                        @error="handleQuestionImageError(row)"
                      >
                        <template v-slot:placeholder>
                          <div class="d-flex align-center justify-center fill-height">
                            <v-progress-circular
                              indeterminate
                              color="#22D3EE"
                              size="28"
                            />
                          </div>
                        </template>
                      </v-img>
                    </div>

                    <!-- Image unavailable -->
                    <div
                      v-else
                      class="history-image-unavailable"
                    >
                      <v-icon size="34">
                        mdi-image-off-outline
                      </v-icon>

                      <div class="mt-2">
                        Image preview unavailable
                      </div>

                      <div class="history-image-hint">
                        The preview may have expired or the original
                        image may no longer be available.
                      </div>

                      <v-btn
                        small
                        outlined
                        class="ghost-btn mt-3"
                        :loading="refreshingImages"
                        :disabled="refreshingImages || importing"
                        @click.stop="refreshQuestionImages"
                      >
                        <v-icon left size="16">
                          mdi-refresh
                        </v-icon>

                        Refresh preview
                      </v-btn>
                    </div>

                    <div class="history-image-footer">
                      <v-icon size="14">
                        mdi-lock-outline
                      </v-icon>

                      Private image · Temporary preview
                    </div>
                  </div>

                  <div class="options-grid">
                    <div
                      v-for="option in getQuestionOptions(row)"
                      :key="option.key"
                      class="question-option"
                      :class="{
                        'correct-option':
                          option.key === row.data.correct_answer
                      }"
                    >
                      <span class="option-letter">
                        {{ option.key }}
                      </span>

                      <span class="option-text">
                        {{ option.text }}
                      </span>

                      <v-icon
                        v-if="option.key === row.data.correct_answer"
                        size="19"
                        class="correct-icon"
                      >
                        mdi-check-circle
                      </v-icon>
                    </div>
                  </div>

                  <div class="answer-box mt-3">
                    <v-icon size="17">
                      mdi-check-decagram-outline
                    </v-icon>

                    Correct answer:
                    <strong>
                      {{ row.data.correct_answer }}
                    </strong>
                  </div>

                  <div
                    v-if="row.data.explanation"
                    class="explanation-box mt-3"
                  >
                    <div class="explanation-title">
                      <v-icon size="16">
                        mdi-lightbulb-outline
                      </v-icon>

                      Explanation
                    </div>

                    <div class="explanation-text">
                      {{ row.data.explanation }}
                    </div>
                  </div>
                </v-expansion-panel-content>
              </v-expansion-panel>
            </v-expansion-panels>

            <div v-else class="question-empty-state">
              <v-icon size="30">
                mdi-text-box-search-outline
              </v-icon>

              <div>
                {{ storedQuestions.length
                  ? 'No questions match your search.'
                  : 'No stored questions found.' }}
              </div>
            </div>

            <!-- Question pagination -->
            <div v-if="questionPageCount > 1" class="question-pagination">
              <v-pagination
                v-model="questionPage"
                :length="questionPageCount"
                :total-visible="5"
                color="#22D3EE"
              />
            </div>

            <!-- Invalid rows notice -->
            <div
              v-if="batchDetails.invalid_count > 0"
              class="invalid-notice mt-4"
            >
              <v-icon size="21">
                mdi-alert-circle-outline
              </v-icon>

              <div>
                <strong>
                  {{ batchDetails.invalid_count }} invalid rows
                </strong>

                <div>
                  These rows were left out of the valid question set.
                </div>

                <div v-if="!batchDetails.invalid_rows_available">
                  Detailed validation errors are not available
                  in the saved import history.
                </div>
              </div>
            </div>

            <!-- Original file availability -->
            <div
              v-if="!batchDetails.original_file_available"
              class="file-notice mt-3"
            >
              <v-icon size="18">
                mdi-information-outline
              </v-icon>

              The original Excel file is not kept. Only the import
              details and valid question data are stored.
            </div>
          </div>
        </v-card-text>

        <v-divider class="divider" />

        <div class="dialog-footer">
          <v-btn
            outlined
            class="ghost-btn"
            :disabled="importing || pendingBatchId !== null"
            @click="detailsDialog = false"
          >
            Close
          </v-btn>

          <v-spacer />

          <v-btn
            v-if="batchDetails && batchDetails.can_view_quiz"
            depressed
            class="primary-btn"
            :disabled="importing || pendingBatchId !== null"
            @click="viewQuiz(batchDetails)"
          >
            <v-icon left size="18">
              mdi-file-document-outline
            </v-icon>

            View manual quiz
          </v-btn>

          <v-btn
            v-if="batchDetails && canResumeBatch(batchDetails)"
            depressed
            class="success-btn"
            :disabled="importing || pendingBatchId !== null"
            @click="openResumeDialog(batchDetails)"
          >
            <v-icon left size="18">
              mdi-play-circle-outline
            </v-icon>

            Resume import
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- ============ FULL IMAGE PREVIEW DIALOG ============ -->
    <v-dialog
      v-model="imagePreviewDialog"
      max-width="1000"
      scrollable
    >
      <v-card class="dialog-card">
        <div class="dialog-header">
          <div class="dialog-header-icon">
            <v-icon size="24">
              mdi-image-outline
            </v-icon>
          </div>

          <div class="dialog-header-content">
            <div class="dialog-title">
              Question image
            </div>

            <div class="dialog-subtitle">
              Excel row {{ selectedImage.rowNumber || '—' }}
            </div>
          </div>

          <v-btn
            icon
            aria-label="Close image preview"
            @click="imagePreviewDialog = false"
          >
            <v-icon>
              mdi-close
            </v-icon>
          </v-btn>
        </div>

        <v-divider class="divider" />

        <v-card-text class="full-image-content pa-4">
          <v-img
            v-if="selectedImage.url"
            :src="selectedImage.url"
            max-height="70vh"
            contain
            @error="handleFullImageError"
          >
            <template v-slot:placeholder>
              <div class="d-flex align-center justify-center fill-height">
                <v-progress-circular
                  indeterminate
                  color="#22D3EE"
                />
              </div>
            </template>
          </v-img>

          <div
            v-else
            class="history-image-unavailable"
          >
            <v-icon size="42">
              mdi-image-off-outline
            </v-icon>

            <div class="mt-2">
              Image preview unavailable
            </div>

            <v-btn
              outlined
              small
              class="ghost-btn mt-3"
              :loading="refreshingImages"
              :disabled="refreshingImages || importing"
              @click="refreshQuestionImages"
            >
              <v-icon left size="16">
                mdi-refresh
              </v-icon>

              Refresh preview
            </v-btn>
          </div>
        </v-card-text>

        <v-divider class="divider" />

        <div class="dialog-footer">
          <v-spacer />

          <v-btn
            outlined
            class="ghost-btn"
            @click="imagePreviewDialog = false"
          >
            Close
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- ============ RESUME IMPORT DIALOG ============ -->
    <v-dialog
      v-model="resumeDialog"
      max-width="500"
      :persistent="importing || pendingBatchId !== null"
    >
      <v-card class="dialog-card">
        <div class="resume-dialog-body">
          <div class="resume-dialog-icon">
            <v-icon size="35">
              mdi-database-import-outline
            </v-icon>
          </div>

          <div class="resume-dialog-title">
            Resume question import?
          </div>

          <div class="resume-dialog-description">
            Confirm this import to create the manual quiz
            using the valid questions from the saved preview.
          </div>

          <div v-if="resumeBatch" class="resume-summary">
            <div class="resume-summary-title">
              {{ quizOf(resumeBatch).title }}
            </div>

            <div class="resume-summary-file">
              {{ resumeBatch.file_name }}
            </div>

            <v-divider class="my-3 divider" />

            <div class="resume-summary-row">
              <span>Valid questions</span>

              <strong class="valid-count">
                {{ summaryOf(resumeBatch).valid_rows }}
              </strong>
            </div>

            <div class="resume-summary-row">
              <span>Invalid questions</span>

              <strong class="invalid-count">
                {{ summaryOf(resumeBatch).invalid_rows }}
              </strong>
            </div>

            <div class="resume-summary-row">
              <span>
                <v-icon size="16">
                  mdi-image-multiple-outline
                </v-icon>

                Questions with images
              </span>

              <strong class="image-count">
                {{ summaryOf(resumeBatch).questions_with_images }}
              </strong>
            </div>

            <div class="resume-summary-row">
              <span>Preview expiry</span>

              <strong>
                {{ formatDateTime(resumeBatch.expires_at) }}
              </strong>
            </div>
          </div>

          <v-alert
            v-if="pendingBatchId !== null"
            type="warning"
            text
            dense
            class="mt-4 text-left"
          >
            The previous import result could not be verified.
            Retry the same batch to check whether the import
            was completed.
          </v-alert>

          <v-alert
            v-else
            type="info"
            text
            dense
            class="mt-4 text-left"
          >
            Valid questions will be imported and invalid rows
            will be skipped. Quiz levels are generated automatically.
          </v-alert>
        </div>

        <v-divider class="divider" />

        <div class="dialog-footer">
          <v-btn
            outlined
            class="ghost-btn"
            :disabled="importing || pendingBatchId !== null"
            @click="resumeDialog = false"
          >
            Cancel
          </v-btn>

          <v-spacer />

          <v-btn
            depressed
            class="success-btn"
            :loading="importing"
            :disabled="!canConfirmResume"
            @click="confirmResumeImport"
          >
            <v-icon left size="18">
              {{ pendingBatchId !== null
                ? 'mdi-refresh'
                : 'mdi-check-circle-outline' }}
            </v-icon>

            {{ pendingBatchId !== null
              ? 'Retry confirmation'
              : 'Confirm import' }}
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- ============ IMPORT SUCCESS DIALOG ============ -->
    <v-dialog v-model="successDialog" max-width="480">
      <v-card class="dialog-card">
        <div class="success-dialog-body">
          <div class="success-dialog-icon">
            <v-icon size="42">
              mdi-check-circle-outline
            </v-icon>
          </div>

          <div class="success-dialog-title">
            Import successful
          </div>

          <div class="success-dialog-description">
            {{ importResult.alreadyImported
              ? 'This batch was already imported successfully.'
              : 'Your questions have been imported successfully.' }}
          </div>

          <div class="success-result-grid mt-4">
            <div class="success-result-item">
              <div class="success-result-value">
                {{ importResult.imported }}
              </div>

              <div class="success-result-label">
                Imported
              </div>
            </div>

            <div class="success-result-item">
              <div class="success-result-value">
                {{ importResult.skipped }}
              </div>

              <div class="success-result-label">
                Skipped
              </div>
            </div>
          </div>

          <div v-if="importResult.quizId" class="success-quiz-reference mt-4">
            Manual quiz #{{ importResult.quizId }}
          </div>

          <v-alert
            v-if="importResult.levelWarning"
            type="warning"
            text
            dense
            class="mt-4 text-left"
          >
            {{ importResult.levelWarning }}
          </v-alert>
        </div>

        <v-divider class="divider" />

        <div class="dialog-footer">
          <v-spacer />

          <v-btn depressed class="primary-btn" @click="successDialog = false">
            Done
          </v-btn>
        </div>
      </v-card>
    </v-dialog>

    <!-- ============ NOTIFICATIONS ============ -->
    <v-snackbar
      v-model="snack.show"
      :color="snack.color"
      :timeout="4500"
      bottom
      right
    >
      {{ snack.text }}

      <template v-slot:action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snack.show = false">
          Close
        </v-btn>
      </template>
    </v-snackbar>
  </div>
</template>

<style scoped>
/* =========================================
   IMAGE MANAGEMENT STYLES
========================================= */

.image-count {
  display: inline-flex;
  align-items: center;
  gap: 5px;
  font-size: 11px;
  font-weight: 600;
  color: var(--ql-violet-text, #7c3aed);
}

.question-image-tag {
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 3px 8px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 600;
  background: rgba(139, 92, 246, 0.1);
  color: var(--ql-violet-text, #7c3aed);
}

.history-question-image {
  padding: 14px;
  border-radius: 10px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(148, 163, 184, 0.035);
}

.history-image-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 12px;
}

.history-image-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 700;
}

.history-image-container {
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 8px;
  background: #ffffff;
  padding: 8px;
  overflow: hidden;
}

.history-preview-image {
  border-radius: 6px;
}

.history-image-unavailable {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 24px 16px;
  text-align: center;
  border: 1.5px dashed rgba(148, 163, 184, 0.45);
  border-radius: 8px;
  color: var(--ql-muted, #64748b);
  font-size: 12px;
}

.history-image-hint {
  margin-top: 6px;
  font-size: 11px;
  max-width: 320px;
  line-height: 1.5;
}

.history-image-footer {
  display: flex;
  align-items: center;
  gap: 6px;
  margin-top: 10px;
  font-size: 11px;
  color: var(--ql-muted, #64748b);
}

.full-image-content {
  min-height: 200px;
  display: flex;
  align-items: center;
  justify-content: center;
  background: rgba(148, 163, 184, 0.035);
}

/* =========================================
   DARK MODE
========================================= */

.theme--dark .history-image-container {
  background: #f8fafc;
}

.theme--dark .history-image-hint,
.theme--dark .history-image-footer {
  color: #94a3b8;
}

.theme--dark .question-image-tag {
  background: rgba(139, 92, 246, 0.15);
  color: #a78bfa;
}

.theme--dark .image-count {
  color: #a78bfa;
}

/* =========================================
   RESPONSIVE
========================================= */

@media (max-width: 600px) {
  .history-question-image {
    padding: 10px;
  }

  .history-image-header {
    flex-wrap: wrap;
  }

  .full-image-content {
    padding: 8px !important;
  }
}
</style>

<script>
const emptyFilters = () => ({
  search: '',
  status: null,
  grade_id: null,
  medium: null,
  date_from: null,
  date_to: null
})

const emptyStatistics = () => ({
  total_batches: 0,
  confirmed_batches: 0,
  previewed_batches: 0,
  expired_batches: 0,
  total_imported_questions: 0
})

const emptyImportResult = () => ({
  quizId: null,
  imported: 0,
  skipped: 0,
  alreadyImported: false,
  levelWarning: null
})

const emptySelectedImage = () => ({
  url: null,
  rowNumber: null
})

export default {
  middleware: 'auth',

  data () {
    return {
      /*
      |--------------------------------------------------------------------------
      | Loading states
      |--------------------------------------------------------------------------
      */

      loading: false,
      loadingGrades: false,
      loadingDetails: false,
      importing: false,
      hasLoaded: false,

      historyError: null,
      detailsError: null,

      /*
      |--------------------------------------------------------------------------
      | History data
      |--------------------------------------------------------------------------
      */

      batches: [],
      grades: [],
      statistics: emptyStatistics(),

      totalRecords: 0,

      filters: emptyFilters(),
      appliedFilters: emptyFilters(),

      tableOptions: {
        page: 1,
        itemsPerPage: 20,
        sortBy: [],
        sortDesc: []
      },

      /*
      |--------------------------------------------------------------------------
      | Request tracking
      |--------------------------------------------------------------------------
      */

      historyRequestId: 0,
      detailsRequestId: 0,
      lastHistoryRequestKey: null,
      historyReady: false,
      destroyed: false,

      /*
      |--------------------------------------------------------------------------
      | Filter options
      |--------------------------------------------------------------------------
      */

      statusOptions: [
        {
          text: 'Confirmed',
          value: 'confirmed'
        },
        {
          text: 'Previewed',
          value: 'previewed'
        },
        {
          text: 'Expired',
          value: 'expired'
        }
      ],

      mediumOptions: [
        {
          text: 'Sinhala',
          value: 'si'
        },
        {
          text: 'English',
          value: 'en'
        },
        {
          text: 'Tamil',
          value: 'ta'
        }
      ],

      /*
      |--------------------------------------------------------------------------
      | Table headers
      |--------------------------------------------------------------------------
      */

      headers: [
        {
          text: 'Excel file',
          value: 'file_name',
          sortable: false,
          width: 230
        },
        {
          text: 'Quiz',
          value: 'quiz',
          sortable: false,
          width: 200
        },
        {
          text: 'Grade / subject',
          value: 'classification',
          sortable: false,
          width: 210
        },
        {
          text: 'Medium',
          value: 'medium',
          sortable: false
        },
        {
          text: 'Questions',
          value: 'summary',
          sortable: false,
          width: 150
        },
        {
          text: 'Status',
          value: 'status',
          sortable: false,
          width: 145
        },
        {
          text: 'Uploaded by',
          value: 'uploaded_by',
          sortable: false,
          width: 175
        },
        {
          text: 'Manual quiz',
          value: 'manual_quiz',
          sortable: false
        },
        {
          text: 'Actions',
          value: 'actions',
          sortable: false,
          align: 'end',
          width: 125
        }
      ],

      /*
      |--------------------------------------------------------------------------
      | Details dialog
      |--------------------------------------------------------------------------
      */

      detailsDialog: false,
      selectedBatch: null,
      batchDetails: null,

      questionSearch: '',
      questionPage: 1,
      questionsPerPage: 10,
      expandedQuestion: null,

      /*
      |--------------------------------------------------------------------------
      | Image preview
      |--------------------------------------------------------------------------
      */

      refreshingImages: false,

      imagePreviewDialog: false,
      selectedImage: emptySelectedImage(),

      /*
      |--------------------------------------------------------------------------
      | Resume import
      |--------------------------------------------------------------------------
      */

      resumeDialog: false,
      resumeBatch: null,

      pendingBatchId: null,

      /*
      |--------------------------------------------------------------------------
      | Import result
      |--------------------------------------------------------------------------
      */

      successDialog: false,
      importResult: emptyImportResult(),

      /*
      |--------------------------------------------------------------------------
      | Expiry timer
      |--------------------------------------------------------------------------
      */

      currentTime: Date.now(),
      expiryTimer: null,

      /*
      |--------------------------------------------------------------------------
      | Notifications
      |--------------------------------------------------------------------------
      */

      snack: {
        show: false,
        text: '',
        color: 'success'
      }
    }
  },

  computed: {
    /*
    |--------------------------------------------------------------------------
    | True when the filter fields differ from what is currently applied
    |--------------------------------------------------------------------------
    */

    filtersDirty () {
      const clean = (filters) => {
        const result = {}

        Object.keys(emptyFilters()).forEach((key) => {
          const value = filters[key]

          result[key] = value === undefined ||
            value === '' ||
            value === null
            ? null
            : String(value).trim()
        })

        return JSON.stringify(result)
      }

      return clean(this.filters) !== clean(this.appliedFilters)
    },

    /*
    |--------------------------------------------------------------------------
    | Statistics cards
    |--------------------------------------------------------------------------
    */

    statisticsTiles () {
      return [
        {
          label: 'Total uploads',
          value: this.statistics.total_batches,
          icon: 'mdi-file-excel-outline',
          cls: 'stat-total',
          description: 'All matching import batches'
        },
        {
          label: 'Confirmed',
          value: this.statistics.confirmed_batches,
          icon: 'mdi-check-circle-outline',
          cls: 'stat-confirmed',
          description: 'Successfully completed'
        },
        {
          label: 'Pending',
          value: this.statistics.previewed_batches,
          icon: 'mdi-clock-outline',
          cls: 'stat-pending',
          description: 'Awaiting confirmation'
        },
        {
          label: 'Expired',
          value: this.statistics.expired_batches,
          icon: 'mdi-clock-alert-outline',
          cls: 'stat-expired',
          description: 'Preview validity ended'
        },
        {
          label: 'Imported questions',
          value: this.statistics.total_imported_questions,
          icon: 'mdi-database-check-outline',
          cls: 'stat-imported',
          description: 'Questions imported successfully'
        }
      ]
    },

    /*
    |--------------------------------------------------------------------------
    | Batch details information
    |--------------------------------------------------------------------------
    */

    detailInfoItems () {
      if (!this.batchDetails) {
        return []
      }

      const batch = this.batchDetails
      const quiz = batch.quiz || {}

      const items = [
        {
          label: 'Quiz title',
          value: quiz.title || '—'
        },
        {
          label: 'Topic',
          value: quiz.topic || '—'
        },
        {
          label: 'Quiz type',
          value: batch.quiz_type === 'government'
            ? 'Government exam'
            : 'School quiz'
        },
        {
          label: 'Grade',
          value: this.getGradeName(batch)
        }
      ]

      if (batch.quiz_type === 'government') {
        const govSubject =
          quiz.government_exam_subject || {}

        items.push({
          label: 'Government exam',
          value: govSubject.government_exam_name || '—'
        })

        items.push({
          label: 'Exam subject',
          value: this.getSubjectName(batch)
        })
      } else {
        items.push({
          label: 'Subject',
          value: this.getSubjectName(batch)
        })

        items.push({
          label: 'Lesson',
          value: this.getLessonName(batch) || '—'
        })
      }

      if (quiz.al_stream) {
        items.push({
          label: 'A/L stream',
          value: this.formatStream(quiz.al_stream)
        })
      }

      items.push(
        {
          label: 'Medium',
          value: quiz.medium_name || '—'
        },
        {
          label: 'Duration',
          value: quiz.time_limit_minutes
            ? `${quiz.time_limit_minutes} minutes`
            : '—'
        },
        {
          label: 'Shuffle questions',
          value: quiz.shuffle_questions ? 'Enabled' : 'Disabled'
        },
        {
          label: 'Uploaded by',
          value: batch.uploaded_by
            ? batch.uploaded_by.name
            : 'Unknown user'
        },
        {
          label: 'Manual quiz ID',
          value: batch.manual_quiz_id
            ? `#${batch.manual_quiz_id}`
            : 'Not created'
        },
        {
          label: 'Batch ID',
          value: batch.batch_id || '—'
        }
      )

      if (quiz.description) {
        items.push({
          label: 'Description',
          value: quiz.description
        })
      }

      return items
    },

    /*
    |--------------------------------------------------------------------------
    | Detail statistics
    |--------------------------------------------------------------------------
    */

    detailSummaryTiles () {
      if (!this.batchDetails) {
        return []
      }

      const summary = this.batchDetails.summary || {}

      return [
        {
          label: 'Total rows',
          value: Number(summary.total_rows || 0),
          cls: 'detail-total'
        },
        {
          label: 'Valid rows',
          value: Number(summary.valid_rows || 0),
          cls: 'detail-valid'
        },
        {
          label: 'Invalid rows',
          value: Number(summary.invalid_rows || 0),
          cls: 'detail-invalid'
        },
        {
          label: 'With images',
          value: Number(summary.questions_with_images || 0),
          cls: 'detail-images'
        },
        {
          label: 'Imported',
          value: Number(summary.imported_questions || 0),
          cls: 'detail-imported'
        },
        {
          label: 'Skipped',
          value: Number(summary.skipped_questions || 0),
          cls: 'detail-skipped'
        }
      ]
    },

    /*
    |--------------------------------------------------------------------------
    | Stored questions
    |--------------------------------------------------------------------------
    */

    storedQuestions () {
      if (
        !this.batchDetails ||
        !Array.isArray(this.batchDetails.rows)
      ) {
        return []
      }

      return this.batchDetails.rows.filter(
        row => row && row.data
      )
    },

    filteredQuestions () {
      const search = String(
        this.questionSearch || ''
      ).trim().toLowerCase()

      if (!search) {
        return this.storedQuestions
      }

      return this.storedQuestions.filter((row) => {
        const data = row.data || {}

        const options = Object.values(
          data.options || {}
        )

        const searchableText = [
          row.row_number,
          data.question_text,
          data.correct_answer,
          data.difficulty,
          data.explanation,
          ...options
        ]
          .filter(value => value !== null && value !== undefined)
          .join(' ')
          .toLowerCase()

        return searchableText.includes(search)
      })
    },

    questionPageCount () {
      return Math.max(
        1,
        Math.ceil(
          this.filteredQuestions.length /
          this.questionsPerPage
        )
      )
    },

    paginatedQuestions () {
      const start =
        (this.questionPage - 1) *
        this.questionsPerPage

      return this.filteredQuestions.slice(
        start,
        start + this.questionsPerPage
      )
    },

    /*
    |--------------------------------------------------------------------------
    | Resume confirmation availability
    |--------------------------------------------------------------------------
    */

    canConfirmResume () {
      if (this.importing || !this.resumeBatch) {
        return false
      }

      // Allow retrying an uncertain import result
      // even if the original preview has expired.
      if (this.pendingBatchId !== null) {
        return (
          this.pendingBatchId ===
          this.resumeBatch.batch_id
        )
      }

      return this.canResumeBatch(
        this.resumeBatch
      )
    }
  },

  watch: {
    /*
    |--------------------------------------------------------------------------
    | Server-side pagination
    |--------------------------------------------------------------------------
    */

    tableOptions: {
      deep: true,

      handler () {
        if (
          !this.historyReady ||
          this.destroyed
        ) {
          return
        }

        this.loadHistory(false)
      }
    },

    /*
    |--------------------------------------------------------------------------
    | Question pagination
    |--------------------------------------------------------------------------
    */

    questionSearch () {
      this.questionPage = 1
      this.expandedQuestion = null
    },

    questionPage () {
      this.expandedQuestion = null
    },

    /*
    |--------------------------------------------------------------------------
    | Dialog cleanup
    |--------------------------------------------------------------------------
    */

    detailsDialog (value) {
      if (!value) {
        this.detailsRequestId += 1
        this.loadingDetails = false

        this.questionSearch = ''
        this.questionPage = 1
        this.expandedQuestion = null

        this.imagePreviewDialog = false
        this.selectedImage = emptySelectedImage()
        this.refreshingImages = false
      }
    },

    imagePreviewDialog (value) {
      if (!value) {
        this.selectedImage = emptySelectedImage()
      }
    },

    resumeDialog (value) {
      if (
        !value &&
        !this.importing &&
        this.pendingBatchId === null
      ) {
        this.resumeBatch = null
      }
    }
  },

  mounted () {
    this.historyReady = true

    this.loadGrades()
    this.loadHistory()

    this.expiryTimer = setInterval(() => {
      this.currentTime = Date.now()
    }, 1000)
  },

  beforeDestroy () {
    this.destroyed = true

    this.historyRequestId += 1
    this.detailsRequestId += 1

    if (this.expiryTimer) {
      clearInterval(this.expiryTimer)
      this.expiryTimer = null
    }
  },

  methods: {
    /*
    |--------------------------------------------------------------------------
    | Safe accessors for batch records
    |--------------------------------------------------------------------------
    */

    quizOf (item) {
      return (item && item.quiz) || {}
    },

    summaryOf (item) {
      const summary = (item && item.summary) || {}

      return {
        total_rows: summary.total_rows || 0,
        valid_rows: summary.valid_rows || 0,
        invalid_rows: summary.invalid_rows || 0,
        imported_questions: summary.imported_questions || 0,
        questions_with_images: Number(
          summary.questions_with_images || 0
        )
      }
    },

    // Opens the resume dialog again for an import that could not be verified.
    reopenPending () {
      if (this.resumeBatch) {
        this.resumeDialog = true
      }
    },

    /*
    |--------------------------------------------------------------------------
    | Extract rows from API responses
    |--------------------------------------------------------------------------
    */

    extractRows (response) {
      if (Array.isArray(response)) {
        return response
      }

      if (!response) {
        return []
      }

      if (Array.isArray(response.data)) {
        return response.data
      }

      if (
        response.data &&
        Array.isArray(response.data.data)
      ) {
        return response.data.data
      }

      if (
        response.data &&
        Array.isArray(response.data.grades)
      ) {
        return response.data.grades
      }

      if (Array.isArray(response.grades)) {
        return response.grades
      }

      return []
    },

    /*
    |--------------------------------------------------------------------------
    | Load grades
    |--------------------------------------------------------------------------
    */

    async loadGrades () {
      this.loadingGrades = true

      try {
        const response = await this.$axios.$get(
          '/admin/grades'
        )

        if (this.destroyed) {
          return
        }

        this.grades = this.extractRows(response)
      } catch (error) {
        if (!this.destroyed) {
          this.notify(
            this.getErrorMessage(
              error,
              'Unable to load grades.'
            ),
            'error'
          )
        }
      } finally {
        if (!this.destroyed) {
          this.loadingGrades = false
        }
      }
    },

    /*
    |--------------------------------------------------------------------------
    | Build history API parameters
    |--------------------------------------------------------------------------
    */

    buildHistoryParams () {
      const params = {
        page: this.tableOptions.page || 1,

        per_page:
          this.tableOptions.itemsPerPage || 20
      }

      Object.keys(this.appliedFilters).forEach((key) => {
        const value = this.appliedFilters[key]

        if (
          value !== null &&
          value !== undefined &&
          value !== ''
        ) {
          params[key] = value
        }
      })

      return params
    },

    /*
    |--------------------------------------------------------------------------
    | Load import history
    |--------------------------------------------------------------------------
    */

    async loadHistory (force = true) {
      if (this.destroyed) {
        return
      }

      const params = this.buildHistoryParams()

      const requestKey = JSON.stringify(params)

      if (
        force === false &&
        requestKey === this.lastHistoryRequestKey
      ) {
        return
      }

      this.lastHistoryRequestKey = requestKey

      const requestId = ++this.historyRequestId

      this.loading = true
      this.historyError = null

      try {
        const response = await this.$axios.$get(
          '/admin/bulk-questions/history',
          {
            params
          }
        )

        if (
          this.destroyed ||
          requestId !== this.historyRequestId
        ) {
          return
        }

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          !response.data.batches
        ) {
          throw new Error(
            'Invalid import history response.'
          )
        }

        const payload = response.data
        const paginator = payload.batches

        this.statistics = {
          ...emptyStatistics(),
          ...(payload.statistics || {})
        }

        this.batches = Array.isArray(paginator.data)
          ? paginator.data
          : []

        this.totalRecords = Number(
          paginator.total || 0
        )

        this.hasLoaded = true

        // Handle a page becoming empty after data changes.
        const lastPage = Math.max(
          1,
          Number(paginator.last_page || 1)
        )

        if (this.tableOptions.page > lastPage) {
          this.tableOptions.page = lastPage
        }
      } catch (error) {
        if (
          this.destroyed ||
          requestId !== this.historyRequestId
        ) {
          return
        }

        this.lastHistoryRequestKey = null

        this.historyError = this.getErrorMessage(
          error,
          'Unable to load import history.'
        )

        this.batches = []
        this.totalRecords = 0
        this.statistics = emptyStatistics()
        this.hasLoaded = false
      } finally {
        if (
          !this.destroyed &&
          requestId === this.historyRequestId
        ) {
          this.loading = false
        }
      }
    },

    /*
    |--------------------------------------------------------------------------
    | Apply filters
    |--------------------------------------------------------------------------
    */

    applyFilters () {
      if (this.importing) {
        return
      }

      const dateFrom = this.filters.date_from
      const dateTo = this.filters.date_to

      if (
        dateFrom &&
        dateTo &&
        dateFrom > dateTo
      ) {
        this.notify(
          'The end date must be on or after the start date.',
          'warning'
        )

        return
      }

      this.appliedFilters = {
        ...this.filters,

        search: String(
          this.filters.search || ''
        ).trim()
      }

      this.tableOptions.page = 1

      this.loadHistory()
    },

    /*
    |--------------------------------------------------------------------------
    | Reset filters
    |--------------------------------------------------------------------------
    */

    resetFilters () {
      if (this.importing) {
        return
      }

      this.filters = emptyFilters()
      this.appliedFilters = emptyFilters()

      this.tableOptions.page = 1

      this.loadHistory()
    },

    /*
    |--------------------------------------------------------------------------
    | View batch details
    |--------------------------------------------------------------------------
    */

    async viewDetails (item) {
      if (
        !item ||
        !item.batch_id ||
        this.importing ||
        this.pendingBatchId !== null
      ) {
        return
      }

      const requestId = ++this.detailsRequestId

      this.selectedBatch = item
      this.batchDetails = null

      this.detailsError = null
      this.loadingDetails = true

      this.questionSearch = ''
      this.questionPage = 1
      this.expandedQuestion = null

      this.imagePreviewDialog = false
      this.selectedImage = emptySelectedImage()

      this.detailsDialog = true

      try {
        const response = await this.$axios.$get(
          `/admin/bulk-questions/history/${encodeURIComponent(item.batch_id)}`
        )

        if (
          this.destroyed ||
          requestId !== this.detailsRequestId
        ) {
          return
        }

        if (
          !response ||
          response.success !== true ||
          !response.data
        ) {
          throw new Error(
            'Invalid batch details response.'
          )
        }

        this.batchDetails = response.data
      } catch (error) {
        if (
          this.destroyed ||
          requestId !== this.detailsRequestId
        ) {
          return
        }

        this.detailsError = this.getErrorMessage(
          error,
          'Unable to retrieve import batch details.'
        )
      } finally {
        if (
          !this.destroyed &&
          requestId === this.detailsRequestId
        ) {
          this.loadingDetails = false
        }
      }
    },

    /*
    |--------------------------------------------------------------------------
    | Grade, subject and lesson names
    |--------------------------------------------------------------------------
    */

    getGradeName (item) {
      const quiz = item && item.quiz
        ? item.quiz
        : {}

      if (quiz.grade && quiz.grade.name) {
        return quiz.grade.name
      }

      return quiz.grade_id
        ? `Grade #${quiz.grade_id}`
        : '—'
    },

    getSubjectName (item) {
      const quiz = item && item.quiz
        ? item.quiz
        : {}

      if (
        item &&
        item.quiz_type === 'government'
      ) {
        if (
          quiz.government_exam_subject &&
          quiz.government_exam_subject.name
        ) {
          return quiz.government_exam_subject.name
        }

        return quiz.government_exam_subject_id
          ? `Exam Subject #${quiz.government_exam_subject_id}`
          : '—'
      }

      if (quiz.subject && quiz.subject.name) {
        return quiz.subject.name
      }

      return quiz.subject_id
        ? `Subject #${quiz.subject_id}`
        : '—'
    },

    getLessonName (item) {
      if (!item || !item.quiz) {
        return null
      }

      if (item.quiz_type === 'government') {
        const subject =
          item.quiz.government_exam_subject

        return subject
          ? subject.government_exam_name
          : null
      }

      const lesson = item.quiz.lesson

      return lesson
        ? lesson.title
        : null
    },

    /*
    |--------------------------------------------------------------------------
    | Format A/L streams
    |--------------------------------------------------------------------------
    */

    formatStream (stream) {
      const streams = {
        bio: 'Biological Science',
        maths: 'Physical Science / Maths',
        technology: 'Technology',
        arts: 'Arts',
        commerce: 'Commerce'
      }

      return streams[stream] ||
        this.capitalize(stream)
    },

    /*
    |--------------------------------------------------------------------------
    | Status formatting
    |--------------------------------------------------------------------------
    */

    statusLabel (status) {
      const labels = {
        confirmed: 'Confirmed',
        previewed: 'Previewed',
        expired: 'Expired'
      }

      return labels[status] ||
        this.capitalize(status)
    },

    statusClass (status) {
      const classes = {
        confirmed: 'status-confirmed',
        previewed: 'status-previewed',
        expired: 'status-expired'
      }

      return classes[status] ||
        'status-unknown'
    },

    statusIcon (status) {
      const icons = {
        confirmed: 'mdi-check-circle-outline',
        previewed: 'mdi-clock-outline',
        expired: 'mdi-clock-alert-outline'
      }

      return icons[status] ||
        'mdi-help-circle-outline'
    },

    /*
    |--------------------------------------------------------------------------
    | Medium formatting
    |--------------------------------------------------------------------------
    */

    mediumClass (medium) {
      const classes = {
        si: 'medium-sinhala',
        en: 'medium-english',
        ta: 'medium-tamil'
      }

      return classes[medium] ||
        'medium-default'
    },

    /*
    |--------------------------------------------------------------------------
    | Difficulty formatting
    |--------------------------------------------------------------------------
    */

    difficultyClass (difficulty) {
      const classes = {
        easy: 'difficulty-easy',
        medium: 'difficulty-medium',
        hard: 'difficulty-hard'
      }

      return classes[difficulty] ||
        'difficulty-unknown'
    },

    capitalize (value) {
      if (!value) {
        return '—'
      }

      const text = String(value)

      return text.charAt(0).toUpperCase() +
        text.slice(1)
    },

    /*
    |--------------------------------------------------------------------------
    | Uploaded user avatar
    |--------------------------------------------------------------------------
    */

    getUserInitial (item) {
      const name =
        item &&
        item.uploaded_by &&
        item.uploaded_by.name
          ? item.uploaded_by.name
          : '?'

      return String(name)
        .trim()
        .charAt(0)
        .toUpperCase() || '?'
    },

    /*
    |--------------------------------------------------------------------------
    | Date formatting
    |--------------------------------------------------------------------------
    */

    formatDate (value) {
      if (!value) {
        return '—'
      }

      const date = new Date(value)

      if (Number.isNaN(date.getTime())) {
        return '—'
      }

      return date.toLocaleDateString(
        'en-GB',
        {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          timeZone: 'Asia/Colombo'
        }
      )
    },

    formatDateTime (value) {
      if (!value) {
        return '—'
      }

      const date = new Date(value)

      if (Number.isNaN(date.getTime())) {
        return '—'
      }

      return date.toLocaleString(
        'en-GB',
        {
          day: '2-digit',
          month: 'short',
          year: 'numeric',
          hour: '2-digit',
          minute: '2-digit',
          hour12: true,
          timeZone: 'Asia/Colombo'
        }
      )
    },

    /*
    |--------------------------------------------------------------------------
    | Batch expiry
    |--------------------------------------------------------------------------
    */

    isBatchExpired (item) {
      if (!item) {
        return false
      }

      // Confirmed imports never become expired.
      if (item.status === 'confirmed') {
        return false
      }

      if (
        item.status === 'expired' ||
        item.is_expired === true
      ) {
        return true
      }

      if (item.status !== 'previewed') {
        return false
      }

      if (!item.expires_at) {
        return true
      }

      const expiry = new Date(
        item.expires_at
      ).getTime()

      if (Number.isNaN(expiry)) {
        return true
      }

      return expiry <= this.currentTime
    },

    expiryLabel (expiresAt) {
      if (!expiresAt) {
        return 'Expired'
      }

      const expiry = new Date(
        expiresAt
      ).getTime()

      if (Number.isNaN(expiry)) {
        return 'Invalid expiry'
      }

      const remaining =
        expiry - this.currentTime

      if (remaining <= 0) {
        return 'Expired'
      }

      const totalSeconds = Math.ceil(
        remaining / 1000
      )

      const minutes = Math.floor(
        totalSeconds / 60
      )

      const seconds = totalSeconds % 60

      return `Expires in ${minutes}m ${seconds}s`
    },

    /*
    |--------------------------------------------------------------------------
    | Effective status
    |--------------------------------------------------------------------------
    */

    effectiveStatus (item) {
      if (!item) {
        return 'unknown'
      }

      if (this.isBatchExpired(item)) {
        return 'expired'
      }

      return item.status
    },

    /*
    |--------------------------------------------------------------------------
    | Question options
    |--------------------------------------------------------------------------
    */

    getQuestionOptions (row) {
      const data = row && row.data
        ? row.data
        : {}

      const options = data.options || {}

      const keys = this.batchDetails &&
        Array.isArray(this.batchDetails.option_keys) &&
        this.batchDetails.option_keys.length
        ? this.batchDetails.option_keys
        : Object.keys(options)

      return keys
        .filter((key) => {
          return options[key] !== undefined &&
            options[key] !== null
        })
        .map(key => ({
          key,
          text: options[key]
        }))
    },

    /*
    |--------------------------------------------------------------------------
    | QUESTION IMAGE SUPPORT
    |--------------------------------------------------------------------------
    */

    hasQuestionImage (row) {
      if (!row || !row.data) {
        return false
      }

      return Boolean(row.data.question_image)
    },

    canViewQuestionImage (row) {
      if (!this.hasQuestionImage(row)) {
        return false
      }

      return Boolean(
        row &&
        row.data &&
        row.data.admin_preview_url
      )
    },

    openQuestionImage (row) {
      if (!this.canViewQuestionImage(row)) {
        this.notify(
          'The image preview is not available. Try refreshing it first.',
          'warning'
        )

        return
      }

      this.selectedImage = {
        url: row.data.admin_preview_url,
        rowNumber: row.row_number
      }

      this.imagePreviewDialog = true
    },

    handleQuestionImageError (row) {
      if (!row || !row.data) {
        return
      }

      // Clear only the temporary URL.
      // The permanent question_image path is retained.
      this.$set(row.data, 'admin_preview_url', null)

      this.notify(
        'Image preview failed to load. Try refreshing the image information.',
        'warning'
      )
    },

    handleFullImageError () {
      this.selectedImage = emptySelectedImage()

      this.notify(
        'Unable to load the full image. Try refreshing the preview.',
        'warning'
      )
    },

    async refreshQuestionImages () {
      if (
        this.refreshingImages ||
        this.importing ||
        !this.batchDetails ||
        !this.batchDetails.batch_id
      ) {
        return
      }

      const batchId = this.batchDetails.batch_id

      this.refreshingImages = true

      try {
        const response = await this.$axios.$get(
          '/admin/bulk-questions/history/' +
          encodeURIComponent(batchId)
        )

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          response.data.batch_id !== batchId ||
          !Array.isArray(response.data.rows)
        ) {
          throw new Error(
            'Invalid image refresh response.'
          )
        }

        if (
          !this.batchDetails ||
          this.batchDetails.batch_id !== batchId
        ) {
          return
        }

        const serverRows = new Map(
          response.data.rows.map(row => [
            Number(row.row_number),
            row
          ])
        )

        // Merge image fields while retaining the
        // originally stored question data.
        this.batchDetails.rows.forEach((row) => {
          if (!row || !row.data) {
            return
          }

          const serverRow = serverRows.get(
            Number(row.row_number)
          )

          if (!serverRow || !serverRow.data) {
            return
          }

          this.$set(row.data, 'question_image',
            serverRow.data.question_image || null)

          this.$set(row.data, 'admin_preview_url',
            serverRow.data.admin_preview_url || null)

          this.$set(row.data, 'has_image',
            Boolean(serverRow.data.question_image))
        })

        // Also update the summary from the server.
        if (response.data.summary) {
          this.$set(
            this.batchDetails,
            'summary',
            {
              ...(this.batchDetails.summary || {}),
              ...response.data.summary
            }
          )
        }

        // Update any open full-image preview.
        if (this.imagePreviewDialog && this.selectedImage.rowNumber) {
          const updated = this.batchDetails.rows.find(
            r => Number(r.row_number) ===
              Number(this.selectedImage.rowNumber)
          )

          if (updated && updated.data) {
            this.selectedImage = {
              url: updated.data.admin_preview_url || null,
              rowNumber: updated.row_number
            }
          }
        }

        this.notify(
          'Image previews refreshed successfully.',
          'success'
        )
      } catch (error) {
        this.notify(
          this.getErrorMessage(
            error,
            'Unable to refresh image previews.'
          ),
          'error'
        )
      } finally {
        this.refreshingImages = false
      }
    },

    /*
    |--------------------------------------------------------------------------
    | Check resume permission
    |--------------------------------------------------------------------------
    */

    canResumeBatch (item) {
      if (!item) {
        return false
      }

      if (item.can_resume !== true) {
        return false
      }

      if (item.status !== 'previewed') {
        return false
      }

      if (this.isBatchExpired(item)) {
        return false
      }

      const summary = item.summary || {}

      return Number(
        summary.valid_rows || 0
      ) > 0
    },

    /*
    |--------------------------------------------------------------------------
    | Open resume confirmation dialog
    |--------------------------------------------------------------------------
    */

    openResumeDialog (item) {
      if (
        this.importing ||
        this.pendingBatchId !== null
      ) {
        return
      }

      if (!this.canResumeBatch(item)) {
        this.notify(
          'This import batch is no longer available for confirmation.',
          'warning'
        )

        return
      }

      this.resumeBatch = item
      this.resumeDialog = true
    },

    /*
    |--------------------------------------------------------------------------
    | Confirm saved import batch
    |--------------------------------------------------------------------------
    */

    async confirmResumeImport () {
      if (!this.canConfirmResume) {
        return
      }

      const batchId = this.pendingBatchId ||
        this.resumeBatch.batch_id

      this.importing = true

      let importCompleted = false
      let shouldRefresh = false

      try {
        const response = await this.$axios.$post(
          '/admin/bulk-questions/import',
          {
            batch_id: batchId
          }
        )

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          response.data.batch_id !== batchId ||
          response.data.status !== 'confirmed'
        ) {
          // The server may have committed the import.
          // Retry using the same batch ID.
          this.pendingBatchId = batchId

          this.notify(
            'Unable to verify the import result. Please retry confirmation.',
            'warning'
          )

          return
        }

        const result = response.data
        const summary = result.summary || {}

        const alreadyImported =
          result.already_imported === true

        let levelWarning = null

        /*
        |--------------------------------------------------------------------------
        | Level generation result
        |--------------------------------------------------------------------------
        */

        if (
          result.level_generation &&
          result.level_generation.success === false
        ) {
          levelWarning =
            result.level_generation.message ||
            'Questions were imported, but automatic level generation failed.'
        } else if (
          alreadyImported &&
          !result.level_generation
        ) {
          levelWarning =
            'This batch was previously confirmed. The original level generation result is not available.'
        }

        if (!result.manual_quiz) {
          levelWarning = [
            levelWarning,
            'The batch is confirmed, but its manual quiz is no longer available.'
          ].filter(Boolean).join(' ')
        }

        this.importResult = {
          quizId: result.manual_quiz_id || null,

          imported: Number(
            summary.imported_questions || 0
          ),

          skipped: Number(
            summary.skipped_questions || 0
          ),

          alreadyImported,

          levelWarning
        }

        this.pendingBatchId = null

        this.resumeDialog = false
        this.detailsDialog = false

        this.resumeBatch = null

        this.successDialog = true

        importCompleted = true
        shouldRefresh = true
      } catch (error) {
        const status =
          error.response &&
          error.response.status
            ? error.response.status
            : null

        const message = this.getErrorMessage(
          error,
          'Unable to confirm the import.'
        )

        /*
        |--------------------------------------------------------------------------
        | Definite application rejection
        |--------------------------------------------------------------------------
        */

        if ([409, 422].includes(status)) {
          this.pendingBatchId = null

          this.resumeDialog = false
          this.resumeBatch = null

          this.detailsDialog = false

          this.notify(
            message,
            'warning'
          )

          shouldRefresh = true

          /*
        |--------------------------------------------------------------------------
        | Authentication / permission / missing batch
        |--------------------------------------------------------------------------
        */
        } else if ([401, 403, 404].includes(status)) {
          // A previously uncertain result must not
          // be treated as a definite failed import.
          if (this.pendingBatchId !== null) {
            this.notify(
              `${message} The previous import result is still unverified.`,
              'warning'
            )
          } else {
            this.resumeDialog = false
            this.resumeBatch = null

            this.notify(
              message,
              'error'
            )

            shouldRefresh = true
          }

          /*
        |--------------------------------------------------------------------------
        | Rate limit
        |--------------------------------------------------------------------------
        */
        } else if (status === 429) {
          this.notify(
            'Too many requests. Please wait before retrying the same batch.',
            'warning'
          )

          /*
        |--------------------------------------------------------------------------
        | Uncertain result: network or server error
        |--------------------------------------------------------------------------
        */
        } else {
          this.pendingBatchId = batchId

          this.notify(
            'The import result could not be verified. Retry the same batch to check its status.',
            'warning'
          )
        }
      } finally {
        this.importing = false
      }

      if (shouldRefresh) {
        await this.loadHistory()
      }

      if (importCompleted) {
        this.notify(
          'Import completed successfully.',
          'success'
        )
      }
    },

    /*
    |--------------------------------------------------------------------------
    | Navigate to manual quizzes
    |--------------------------------------------------------------------------
    */

    viewQuiz (item) {
      if (
        this.importing ||
        this.pendingBatchId !== null
      ) {
        return
      }

      if (
        !item ||
        !item.can_view_quiz ||
        !item.manual_quiz_id
      ) {
        this.notify(
          'The manual quiz is not available.',
          'warning'
        )

        return
      }

      this.$router.push({
        path: '/questions/manual-quizzes',

        query: {
          quiz_id: String(item.manual_quiz_id)
        }
      })
    },

    /*
    |--------------------------------------------------------------------------
    | API error messages
    |--------------------------------------------------------------------------
    */

    getErrorMessage (error, fallback) {
      const response =
        error &&
        error.response &&
        error.response.data

      if (response && response.errors) {
        const errors = Object.values(
          response.errors
        )

        for (const messages of errors) {
          if (
            Array.isArray(messages) &&
            messages.length
          ) {
            return String(messages[0])
          }

          if (typeof messages === 'string') {
            return messages
          }
        }
      }

      if (
        response &&
        typeof response.message === 'string' &&
        !response.exception
      ) {
        return response.message
      }

      return fallback ||
        'Something went wrong. Please try again.'
    },

    /*
    |--------------------------------------------------------------------------
    | Snackbar notification
    |--------------------------------------------------------------------------
    */

    notify (message, color = 'success') {
      this.snack = {
        show: true,
        text: message,
        color
      }
    }
  },

  head () {
    return {
      title: 'Import History | QuizLanka AI'
    }
  },

  /*
  |--------------------------------------------------------------------------
  | Prevent navigation during uncertain imports
  |--------------------------------------------------------------------------
  */

  beforeRouteLeave (to, from, next) {
    if (this.importing) {
      this.notify(
        'Please wait until the import is completed.',
        'warning'
      )

      next(false)
      return
    }

    if (this.pendingBatchId !== null) {
      this.notify(
        'Please retry the pending import confirmation before leaving.',
        'warning'
      )

      next(false)
      return
    }

    next()
  }
}
</script>

<style scoped>
/* ---------- Header ---------- */
.page-head { display: flex; align-items: flex-start; justify-content: space-between; gap: 16px; flex-wrap: wrap; }
.page-eyebrow { color: #22D3EE; font-size: 11px; font-weight: 700; letter-spacing: 1.4px; margin-bottom: 6px; }
.page-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle { color: #94A3B8; font-size: 14px; line-height: 1.5; max-width: 660px; margin: 6px 0 0; }
.head-actions { display: flex; gap: 10px; flex-wrap: wrap; }

/* ---------- Buttons ---------- */
.ghost-btn {
  color: #CBD5E1 !important;
  border-color: rgba(148, 163, 184, 0.3) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.primary-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.primary-btn.is-dirty { box-shadow: 0 0 0 3px rgba(34, 211, 238, 0.28) !important; }
.success-btn {
  background: #34D399 !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.reset-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }
.v-btn.v-btn--disabled.primary-btn,
.v-btn.v-btn--disabled.success-btn { opacity: 0.45; }
.v-btn:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

/* ---------- Statistics ---------- */
.stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(190px, 1fr)); gap: 12px; }
.stat-card {
  padding: 16px 18px;
  background: rgba(17, 25, 45, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
}
.stat-top { display: flex; align-items: center; justify-content: space-between; gap: 8px; }
.stat-label { color: #94A3B8; font-size: 13px; font-weight: 600; }
.stat-icon { display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 10px; }
.stat-icon .v-icon { color: inherit !important; }
.stat-value { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-size: 28px; font-weight: 700; line-height: 1.1; margin-top: 10px; }
.stat-description { color: #64748B; font-size: 12px; margin-top: 4px; }
.stat-total .stat-icon     { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.stat-confirmed .stat-icon { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.stat-pending .stat-icon   { background: rgba(245, 158, 11, 0.14); color: #FBBF24; }
.stat-expired .stat-icon   { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.stat-imported .stat-icon  { background: rgba(139, 92, 246, 0.14); color: #A78BFA; }

/* ---------- Panel ---------- */
.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
  overflow: hidden;
}
.divider { border-color: rgba(148, 163, 184, 0.12) !important; }
.card-head { display: flex; align-items: center; gap: 12px; padding: 16px 20px; }
.card-icon { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; flex: 0 0 auto; }
.card-icon .v-icon { color: inherit !important; }
.card-icon.tone-cyan { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.card-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 16px; }
.card-sub { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }
.record-count { padding: 4px 12px; border-radius: 999px; background: rgba(148, 163, 184, 0.14); color: #CBD5E1; font-size: 12.5px; font-weight: 600; white-space: nowrap; }

.filter-section { padding-top: 0 !important; }
.dirty-hint { display: inline-flex; align-items: center; gap: 6px; color: #22D3EE; font-size: 12.5px; }
.dirty-hint .v-icon { color: inherit !important; }

/* ---------- Fields ---------- */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: rgba(255, 255, 255, 0.03) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: rgba(148, 163, 184, 0.25) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection { color: #F1F5F9 !important; }
.dark-field ::v-deep input[type='date'] { color-scheme: dark; }
.dark-field ::v-deep .v-label { color: #94A3B8 !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: #22D3EE !important; }
.dark-field ::v-deep .v-icon { color: #64748B !important; }
.dark-field.v-input--is-disabled { opacity: 0.6; }

::v-deep .v-menu__content .v-list { background: #0F1729 !important; }
::v-deep .v-menu__content .v-list-item__title { color: #E2E8F0 !important; }
::v-deep .v-menu__content .v-list-item--active { background: rgba(34, 211, 238, 0.12) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: rgba(255, 255, 255, 0.05) !important; }

/* ---------- Table ---------- */
.history-table { background: transparent !important; }
.history-table ::v-deep table { background: transparent; }
.history-table ::v-deep th {
  background: rgba(148, 163, 184, 0.05) !important;
  color: #94A3B8 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  height: 46px !important;
  white-space: nowrap;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
}
.history-table ::v-deep td {
  color: #E2E8F0 !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08) !important;
  font-size: 14px;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
  vertical-align: top;
}
.history-table ::v-deep tbody tr:hover { background: rgba(255, 255, 255, 0.03) !important; }
.history-table ::v-deep .v-data-footer { color: #94A3B8 !important; border-top: 1px solid rgba(148, 163, 184, 0.12) !important; }
.history-table ::v-deep .v-data-footer .v-icon,
.history-table ::v-deep .v-select__selection { color: #94A3B8 !important; }

.cell-sub { color: #64748B; font-size: 12px; margin-top: 2px; line-height: 1.4; }

.file-cell { display: flex; align-items: center; gap: 12px; min-width: 210px; }
.excel-icon { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 40px; height: 40px; border-radius: 10px; background: rgba(52, 211, 153, 0.14); color: #34D399; }
.excel-icon .v-icon { color: inherit !important; }
.file-content { min-width: 0; }
.file-name { color: #F1F5F9; font-weight: 600; font-size: 14px; word-break: break-all; line-height: 1.35; }

.quiz-cell { min-width: 180px; }
.quiz-name { color: #F1F5F9; font-weight: 600; line-height: 1.35; }
.type-tag { display: inline-block; margin-top: 6px; padding: 2px 10px; border-radius: 999px; font-size: 11.5px; font-weight: 600; }
.type-school     { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.type-government { background: rgba(139, 92, 246, 0.14); color: #A78BFA; }

.classification-cell { min-width: 180px; }
.grade-name { color: #F1F5F9; font-weight: 600; }
.subject-name { color: #CBD5E1; font-size: 13px; margin-top: 1px; }

.medium-tag { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; white-space: nowrap; }
.medium-sinhala { background: rgba(245, 158, 11, 0.16); color: #FBBF24; }
.medium-english { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.medium-tamil   { background: rgba(236, 72, 153, 0.14); color: #F472B6; }
.medium-default { background: rgba(148, 163, 184, 0.14); color: #CBD5E1; }

.question-counts { min-width: 130px; }
.total-count { color: #F1F5F9; font-weight: 600; }
.count-row { display: flex; flex-wrap: wrap; gap: 4px 10px; margin-top: 3px; }
.valid-count,
.invalid-count { display: inline-flex; align-items: center; gap: 3px; font-size: 12px; font-weight: 600; }
.valid-count { color: #34D399; }
.invalid-count { color: #F87171; }
.valid-count .v-icon,
.invalid-count .v-icon { color: inherit !important; }
.imported-count { color: #A78BFA; font-size: 12px; font-weight: 600; margin-top: 3px; }

.status-cell { min-width: 120px; }
.status-tag { display: inline-flex; align-items: center; gap: 6px; padding: 4px 12px; border-radius: 999px; font-size: 12.5px; font-weight: 600; white-space: nowrap; }
.status-tag .v-icon { color: inherit !important; }
.status-confirmed { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.status-previewed { background: rgba(245, 158, 11, 0.16); color: #FBBF24; }
.status-expired   { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.status-unknown   { background: rgba(148, 163, 184, 0.14); color: #CBD5E1; }

.uploader-cell { display: flex; align-items: center; gap: 10px; min-width: 150px; }
.user-avatar { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 30px; height: 30px; border-radius: 50%; background: linear-gradient(135deg, #22D3EE, #6366F1); color: #0B1120; font-size: 12px; font-weight: 700; }
.uploader-name { color: #F1F5F9; font-size: 13.5px; font-weight: 600; }

.quiz-id { color: #F1F5F9; font-weight: 600; }
.quiz-state { display: inline-block; margin-top: 4px; padding: 1px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; }
.quiz-active   { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.quiz-inactive { background: rgba(148, 163, 184, 0.14); color: #94A3B8; }

.table-actions { display: inline-flex; gap: 2px; }
.action-btn:hover { background: rgba(255, 255, 255, 0.06); }
.view-btn   { color: #22D3EE !important; }
.quiz-btn   { color: #A78BFA !important; }
.resume-btn { color: #34D399 !important; }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: 44px 16px; text-align: center; }
.empty-icon { color: #475569; }
.empty-icon .v-icon { color: inherit !important; }
.empty-title { color: #E2E8F0; font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-description { color: #64748B; font-size: 13.5px; margin-top: 4px; }
.empty-actions { display: flex; gap: 10px; flex-wrap: wrap; justify-content: center; margin-top: 16px; }

/* ---------- Dialogs ---------- */
.dialog-card { background: #0F1729 !important; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 14px; }
.dialog-header { display: flex; align-items: center; gap: 14px; padding: 18px 20px; }
.dialog-header-icon { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 44px; height: 44px; border-radius: 12px; background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.dialog-header-icon .v-icon { color: inherit !important; }
.dialog-header-content { flex: 1; min-width: 0; }
.dialog-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; font-size: 18px; }
.dialog-subtitle { color: #94A3B8; font-size: 13px; margin-top: 2px; word-break: break-all; }
.dialog-content { padding: 18px 24px !important; max-height: 72vh; }
.dialog-footer { display: flex; align-items: center; gap: 10px; flex-wrap: wrap; padding: 14px 20px; }
.details-loading { padding: 8px 0; }

.detail-status-row { display: flex; align-items: center; gap: 12px; margin-bottom: 18px; }
.batch-reference { color: #94A3B8; font-size: 13px; font-weight: 600; }
.section-heading { display: flex; align-items: center; gap: 8px; color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 15px; margin-bottom: 12px; }
.section-heading .v-icon { color: #22D3EE !important; }

.details-info-grid { display: grid; grid-template-columns: repeat(auto-fill, minmax(210px, 1fr)); gap: 10px; }
.detail-info-item { padding: 10px 12px; border: 1px solid rgba(148, 163, 184, 0.14); border-radius: 10px; background: rgba(255, 255, 255, 0.02); }
.detail-info-label { color: #94A3B8; font-size: 12px; }
.detail-info-value { color: #F1F5F9; font-size: 13.5px; font-weight: 600; margin-top: 2px; word-break: break-word; }

.detail-stats-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(120px, 1fr)); gap: 10px; }
.detail-stat { padding: 12px 14px; border-radius: 12px; border: 1px solid transparent; }
.detail-stat-value { font-family: 'Sora', 'Poppins', sans-serif; font-size: 24px; font-weight: 700; line-height: 1.1; }
.detail-stat-label { font-size: 12px; font-weight: 600; margin-top: 2px; }
.detail-total    { background: rgba(59, 130, 246, 0.1);  border-color: rgba(59, 130, 246, 0.25);  color: #60A5FA; }
.detail-valid    { background: rgba(52, 211, 153, 0.1);  border-color: rgba(52, 211, 153, 0.25);  color: #34D399; }
.detail-invalid  { background: rgba(248, 113, 113, 0.1); border-color: rgba(248, 113, 113, 0.25); color: #F87171; }
.detail-imported { background: rgba(139, 92, 246, 0.1);  border-color: rgba(139, 92, 246, 0.25);  color: #A78BFA; }
.detail-skipped  { background: rgba(245, 158, 11, 0.1);  border-color: rgba(245, 158, 11, 0.25);  color: #FBBF24; }

.timeline-grid { display: grid; grid-template-columns: repeat(auto-fit, minmax(210px, 1fr)); gap: 10px; }
.timeline-item { display: flex; align-items: center; gap: 12px; padding: 10px 12px; border: 1px solid rgba(148, 163, 184, 0.14); border-radius: 10px; }
.timeline-icon { flex: 0 0 auto; display: inline-flex; align-items: center; justify-content: center; width: 36px; height: 36px; border-radius: 10px; background: rgba(148, 163, 184, 0.12); color: #94A3B8; }
.timeline-icon .v-icon { color: inherit !important; }
.timeline-label { color: #94A3B8; font-size: 12px; }
.timeline-value { color: #F1F5F9; font-size: 13.5px; font-weight: 600; }

.questions-heading { display: flex; align-items: center; flex-wrap: wrap; gap: 12px; margin-bottom: 6px; }
.question-search { max-width: 280px; min-width: 200px; flex: 1 1 220px; }
.stored-question-note { color: #64748B; font-size: 12.5px; margin-bottom: 12px; }

.question-panels { border: 1px solid rgba(148, 163, 184, 0.14); border-radius: 12px; overflow: hidden; }
.question-panel { background: transparent !important; border-bottom: 1px solid rgba(148, 163, 184, 0.1); }
.question-panel:last-child { border-bottom: 0; }
.question-panel ::v-deep .v-expansion-panel-header { padding: 12px 16px; min-height: 0; }
.question-panel ::v-deep .v-expansion-panel-header__icon .v-icon { color: #94A3B8 !important; }
.question-panel ::v-deep .v-expansion-panel-content__wrap { padding: 0 16px 16px; }
.question-panel-header { min-width: 0; }
.question-meta { display: flex; align-items: center; gap: 10px; margin-bottom: 4px; }
.row-number { color: #64748B; font-size: 12px; font-weight: 600; }
.question-text { color: #F1F5F9; font-size: 14px; line-height: 1.55; }

.difficulty-tag { display: inline-block; padding: 1px 9px; border-radius: 999px; font-size: 11.5px; font-weight: 600; }
.difficulty-easy    { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.difficulty-medium  { background: rgba(245, 158, 11, 0.16); color: #FBBF24; }
.difficulty-hard    { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.difficulty-unknown { background: rgba(148, 163, 184, 0.14); color: #CBD5E1; }

.options-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 8px; }
@media (max-width: 700px) { .options-grid { grid-template-columns: 1fr; } }
.question-option { display: flex; align-items: center; gap: 10px; padding: 8px 12px; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 10px; }
.correct-option { border-color: rgba(52, 211, 153, 0.55); background: rgba(52, 211, 153, 0.08); }
.option-letter { flex: 0 0 28px; width: 28px; height: 28px; display: inline-flex; align-items: center; justify-content: center; border-radius: 50%; background: rgba(148, 163, 184, 0.18); color: #E2E8F0; font-size: 12.5px; font-weight: 700; }
.correct-option .option-letter { background: #34D399; color: #052E16; }
.option-text { flex: 1; color: #E2E8F0; font-size: 13.5px; line-height: 1.5; }
.correct-icon { color: #34D399 !important; }

.answer-box { display: flex; align-items: center; gap: 6px; color: #94A3B8; font-size: 13px; }
.answer-box .v-icon { color: #34D399 !important; }
.answer-box strong { color: #34D399; }
.explanation-box { padding: 10px 14px; border-left: 3px solid #22D3EE; border-radius: 0 10px 10px 0; background: rgba(34, 211, 238, 0.06); }
.explanation-title { display: flex; align-items: center; gap: 6px; color: #22D3EE; font-size: 12.5px; font-weight: 700; }
.explanation-title .v-icon { color: inherit !important; }
.explanation-text { color: #CBD5E1; font-size: 13.5px; line-height: 1.6; margin-top: 3px; }

.question-empty-state { display: flex; flex-direction: column; align-items: center; gap: 6px; padding: 28px 12px; border: 1px dashed rgba(148, 163, 184, 0.25); border-radius: 12px; color: #64748B; font-size: 13.5px; text-align: center; }
.question-empty-state .v-icon { color: #475569 !important; }
.question-pagination { display: flex; justify-content: center; margin-top: 14px; }
.question-pagination ::v-deep .v-pagination__item { background: transparent !important; color: #CBD5E1 !important; box-shadow: none; }
.question-pagination ::v-deep .v-pagination__item--active { background: #22D3EE !important; color: #0B1120 !important; }
.question-pagination ::v-deep .v-pagination__navigation { background: transparent !important; box-shadow: none; }
.question-pagination ::v-deep .v-pagination__navigation .v-icon { color: #94A3B8 !important; }

.invalid-notice { display: flex; align-items: flex-start; gap: 12px; padding: 12px 14px; border-left: 3px solid #F87171; border-radius: 0 10px 10px 0; background: rgba(248, 113, 113, 0.08); color: #FCA5A5; font-size: 13.5px; line-height: 1.55; }
.invalid-notice strong { color: #F87171; }
.invalid-notice .v-icon { color: #F87171 !important; }
.file-notice { display: flex; align-items: center; gap: 8px; padding: 10px 14px; border-radius: 10px; background: rgba(148, 163, 184, 0.08); color: #94A3B8; font-size: 13px; }
.file-notice .v-icon { color: inherit !important; }

/* Resume + success */
.resume-dialog-body,
.success-dialog-body { text-align: center; padding: 28px 28px 20px; }
.resume-dialog-icon,
.success-dialog-icon { display: inline-flex; align-items: center; justify-content: center; width: 68px; height: 68px; border-radius: 50%; }
.resume-dialog-icon { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.success-dialog-icon { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.resume-dialog-icon .v-icon,
.success-dialog-icon .v-icon { color: inherit !important; }
.resume-dialog-title,
.success-dialog-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; font-size: 19px; margin-top: 14px; }
.resume-dialog-description,
.success-dialog-description { color: #94A3B8; font-size: 14px; line-height: 1.6; margin-top: 8px; }

.resume-summary { margin-top: 16px; padding: 14px 16px; border: 1px solid rgba(148, 163, 184, 0.14); border-radius: 12px; text-align: left; background: rgba(255, 255, 255, 0.02); }
.resume-summary-title { color: #F1F5F9; font-weight: 600; font-size: 15px; }
.resume-summary-file { color: #94A3B8; font-size: 12.5px; margin-top: 2px; word-break: break-all; }
.resume-summary-row { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 4px 0; color: #94A3B8; font-size: 13.5px; }
.resume-summary-row strong { color: #F1F5F9; font-size: 13.5px; }
.resume-summary-row .valid-count { color: #34D399; }
.resume-summary-row .invalid-count { color: #F87171; }

.success-result-grid { display: grid; grid-template-columns: 1fr 1fr; gap: 10px; }
.success-result-item { padding: 12px; border: 1px solid rgba(148, 163, 184, 0.14); border-radius: 12px; }
.success-result-value { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-size: 26px; font-weight: 700; }
.success-result-label { color: #94A3B8; font-size: 12.5px; }
.success-quiz-reference { color: #22D3EE; font-size: 13.5px; font-weight: 600; }

@media (prefers-reduced-motion: reduce) { .primary-btn { transition: none; } }
</style>
