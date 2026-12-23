<template>
  <div class="bulk-question-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <div class="page-eyebrow">
          QUESTION MANAGEMENT
        </div>

        <h1 class="page-title">
          Bulk question import
        </h1>

        <p class="page-subtitle">
          Create a quiz by uploading questions from an Excel file.
        </p>
      </div>

      <div class="head-actions">
        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy || pendingConfirmation"
          @click="resetEverything"
        >
          <v-icon left size="18">
            mdi-refresh
          </v-icon>
          Start over
        </v-btn>

        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy || pendingConfirmation"
          @click="$router.push('/questions/bulk-question-import-history')"
        >
          <v-icon left size="18">
            mdi-history
          </v-icon>
          Import History
        </v-btn>

        <v-btn
          outlined
          class="ghost-btn"
          :disabled="busy || pendingConfirmation"
          @click="$router.push('/questions')"
        >
          <v-icon left size="18">
            mdi-arrow-left
          </v-icon>
          Question bank
        </v-btn>
      </div>
    </div>

    <!-- ============ WORKFLOW ============ -->
    <ol class="workflow mb-6" aria-label="Import progress">
      <li
        v-for="(step, index) in workflowSteps"
        :key="step.title"
        class="workflow-step"
        :class="{
          'step-active': currentStep === index + 1,
          'step-done': currentStep > index + 1
        }"
        :aria-current="currentStep === index + 1 ? 'step' : null"
      >
        <div class="step-number">
          <v-icon v-if="currentStep > index + 1" size="18">
            mdi-check
          </v-icon>
          <span v-else>{{ index + 1 }}</span>
        </div>

        <div class="step-text">
          <div class="step-title">
            {{ step.title }}
          </div>
          <div class="step-sub">
            {{ step.description }}
          </div>
        </div>
      </li>
    </ol>

    <v-row>
      <!-- ============ MAIN CONTENT ============ -->
      <v-col cols="12">
        <!-- ============ 1. QUIZ DETAILS ============ -->
        <v-card class="panel-card mb-5" flat>
          <div class="card-head">
            <span class="card-icon tone-cyan">
              <v-icon size="22">
                mdi-clipboard-text-outline
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Quiz information
              </div>
              <div class="card-sub">
                Choose where the imported questions belong.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <fieldset
              :disabled="busy || imported || pendingConfirmation"
              class="form-fieldset"
            >
              <h3 class="group-title">
                About the quiz
              </h3>

              <v-row dense>
                <v-col cols="12" md="7">
                  <v-text-field
                    v-model="quiz.title"
                    label="Quiz title *"
                    placeholder="Example: Mathematics Practice Quiz"
                    outlined
                    dense
                    maxlength="255"
                    hide-details
                    class="dark-field"
                    :disabled="busy || imported || pendingConfirmation"
                  />
                </v-col>

                <v-col cols="12" md="5">
                  <v-text-field
                    v-model="quiz.topic"
                    label="Topic (optional)"
                    outlined
                    dense
                    maxlength="255"
                    hide-details
                    class="dark-field"
                    :disabled="busy || imported || pendingConfirmation"
                  />
                </v-col>

                <v-col cols="12">
                  <v-textarea
                    v-model="quiz.description"
                    label="Description (optional)"
                    outlined
                    dense
                    rows="2"
                    auto-grow
                    hide-details
                    class="dark-field"
                    :disabled="busy || imported || pendingConfirmation"
                  />
                </v-col>
              </v-row>

              <!-- Classification -->
              <h3 class="group-title mt-5">
                Where it belongs
              </h3>

              <p class="group-hint">
                Select the grade first. Each choice unlocks the next one.
              </p>

              <v-row dense>
                <!-- Grade -->
                <v-col cols="12" md="4">
                  <v-select
                    v-model="quiz.grade_id"
                    :items="grades"
                    item-text="name"
                    item-value="id"
                    label="Grade *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingGrades"
                    :disabled="
                      loadingGrades ||
                        busy ||
                        imported ||
                        pendingConfirmation
                    "
                  />
                </v-col>

                <!-- A/L Stream -->
                <v-col
                  v-if="isAlGrade && !isGovGrade"
                  cols="12"
                  md="4"
                >
                  <v-select
                    v-model="quiz.al_stream"
                    :items="streamOptions"
                    item-text="text"
                    item-value="value"
                    label="A/L stream *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :disabled="
                      busy || imported || pendingConfirmation
                    "
                  />
                </v-col>

                <!-- Government Exam -->
                <v-col v-if="isGovGrade" cols="12" md="4">
                  <v-autocomplete
                    v-model="quiz.government_exam_id"
                    :items="governmentExams"
                    item-text="name"
                    item-value="id"
                    label="Government exam *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingGovernmentExams"
                    :disabled="
                      loadingGovernmentExams ||
                        busy ||
                        imported ||
                        pendingConfirmation
                    "
                  />
                </v-col>

                <!-- Government Exam Subject -->
                <v-col v-if="isGovGrade" cols="12" md="4">
                  <v-autocomplete
                    v-model="quiz.government_exam_subject_id"
                    :items="governmentExamSubjects"
                    item-text="name"
                    item-value="id"
                    label="Exam subject *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingGovernmentSubjects"
                    :disabled="
                      !quiz.government_exam_id ||
                        loadingGovernmentSubjects ||
                        busy ||
                        imported ||
                        pendingConfirmation
                    "
                  />
                </v-col>

                <!-- School Subject -->
                <v-col
                  v-if="quiz.grade_id && !isGovGrade"
                  cols="12"
                  md="4"
                >
                  <v-autocomplete
                    v-model="quiz.subject_id"
                    :items="subjects"
                    item-text="name"
                    item-value="id"
                    label="Subject *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingSubjects"
                    :disabled="
                      !canSelectSubject ||
                        loadingSubjects ||
                        busy ||
                        imported ||
                        pendingConfirmation
                    "
                    no-data-text="No subjects available"
                  />
                </v-col>

                <!-- Term -->
                <v-col
                  v-if="quiz.subject_id && !isGovGrade"
                  cols="12"
                  md="4"
                >
                  <v-select
                    v-model="quiz.exam_term_id"
                    :items="terms"
                    item-text="name"
                    item-value="id"
                    label="Term *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingTerms"
                    :disabled="
                      loadingTerms ||
                        busy ||
                        imported ||
                        pendingConfirmation
                    "
                  />
                </v-col>

                <!-- Lesson -->
                <v-col
                  v-if="quiz.exam_term_id && !isGovGrade"
                  cols="12"
                  md="4"
                >
                  <v-autocomplete
                    v-model="quiz.lesson_id"
                    :items="lessons"
                    item-text="title"
                    item-value="id"
                    label="Lesson *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :loading="loadingLessons"
                    :disabled="
                      loadingLessons ||
                        !lessons.length ||
                        busy ||
                        imported ||
                        pendingConfirmation
                    "
                    no-data-text="No lessons available for this term"
                  />
                </v-col>
              </v-row>

              <!-- Settings -->
              <h3 class="group-title mt-5">
                Quiz settings
              </h3>

              <v-row dense align="center">
                <v-col cols="12" md="4">
                  <v-select
                    v-model="quiz.medium"
                    :items="mediums"
                    item-text="text"
                    item-value="value"
                    label="Medium *"
                    outlined
                    dense
                    hide-details
                    class="dark-field"
                    :disabled="
                      busy || imported || pendingConfirmation
                    "
                  />
                </v-col>

                <v-col cols="12" md="4">
                  <v-text-field
                    :value="durationLabel"
                    label="Time limit"
                    outlined
                    dense
                    readonly
                    hide-details
                    class="dark-field"
                  />
                </v-col>

                <v-col cols="12" md="4">
                  <div class="switch-row">
                    <div>
                      <div class="switch-title">
                        Shuffle questions
                      </div>
                      <div class="switch-sub">
                        Random order for students
                      </div>
                    </div>

                    <v-switch
                      v-model="quiz.shuffle_questions"
                      color="success"
                      inset
                      hide-details
                      class="mt-0 pt-0"
                      aria-label="Shuffle questions"
                      :disabled="
                        busy || imported || pendingConfirmation
                      "
                    />
                  </div>
                </v-col>
              </v-row>
            </fieldset>
          </v-card-text>
        </v-card>

        <!-- ============ 2. EXCEL UPLOAD ============ -->
        <v-card class="panel-card mb-5" flat>
          <div class="card-head">
            <span class="card-icon tone-green">
              <v-icon size="22">
                mdi-file-excel-outline
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Upload Excel file
              </div>

              <div class="card-sub">
                Download a template, add your questions and upload the file.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <!-- ============ DOWNLOAD TEMPLATES ============ -->
            <div class="template-section mb-5">
              <h3 class="group-title mb-3">
                Download Excel template
              </h3>

              <v-row dense>
                <!-- Standard MCQ Template -->
                <v-col cols="12" md="6">
                  <a
                    href="/templates/bulk_questions_template.xlsx"
                    download="bulk_questions_template.xlsx"
                    class="template-link"
                    :class="{
                      'template-link--recommended':
                        quiz.grade_id && !isAlGrade
                    }"
                  >
                    <div class="template-icon">
                      <v-icon size="26">
                        mdi-file-excel-outline
                      </v-icon>
                    </div>

                    <div class="template-content">
                      <strong>Standard MCQ</strong>

                      <span>
                        School &amp; Government · A–D
                      </span>

                      <span
                        v-if="quiz.grade_id && !isAlGrade"
                        class="template-recommended"
                      >
                        Recommended for this quiz
                      </span>
                    </div>

                    <v-icon size="20">
                      mdi-download
                    </v-icon>
                  </a>
                </v-col>

                <!-- A/L MCQ Template -->
                <v-col cols="12" md="6">
                  <a
                    href="/templates/bulk_questions_al_template.xlsx"
                    download="bulk_questions_al_template.xlsx"
                    class="template-link"
                    :class="{
                      'template-link--recommended':
                        isAlGrade && !isGovGrade
                    }"
                  >
                    <div class="template-icon">
                      <v-icon size="26">
                        mdi-file-excel-outline
                      </v-icon>
                    </div>

                    <div class="template-content">
                      <strong>A/L MCQ</strong>

                      <span>
                        Advanced Level · A–E
                      </span>

                      <span
                        v-if="isAlGrade && !isGovGrade"
                        class="template-recommended"
                      >
                        Recommended for this quiz
                      </span>
                    </div>

                    <v-icon size="20">
                      mdi-download
                    </v-icon>
                  </a>
                </v-col>
              </v-row>
            </div>

            <!-- ============ UPLOAD INFORMATION ============ -->
            <div class="upload-hint mb-3">
              <v-icon size="17">
                mdi-information-outline
              </v-icon>

              <span v-if="quiz.grade_id">
                This quiz requires {{ optionKeys.length }}
                answer options ({{ optionKeys.join(', ') }}).
                Keep the Excel column headings unchanged.
              </span>

              <span v-else>
                Select a grade to identify the correct template.
              </span>
            </div>

            <!-- ============ DROP ZONE ============ -->
            <div
              v-if="!selectedFile"
              class="upload-zone"
              :class="{
                'upload-zone--active': dragging,
                'upload-zone--disabled':
                  busy || imported || pendingConfirmation
              }"
              role="button"
              :tabindex="
                busy || imported || pendingConfirmation ? -1 : 0
              "
              :aria-disabled="
                busy || imported || pendingConfirmation
                  ? 'true'
                  : 'false'
              "
              @click="
                !busy &&
                  !imported &&
                  !pendingConfirmation &&
                  openFilePicker()
              "
              @keyup.enter="
                !busy &&
                  !imported &&
                  !pendingConfirmation &&
                  openFilePicker()
              "
              @keydown.space.prevent="
                !busy &&
                  !imported &&
                  !pendingConfirmation &&
                  openFilePicker()
              "
              @dragover.prevent="
                dragging = !busy &&
                  !imported &&
                  !pendingConfirmation
              "
              @dragleave.prevent="dragging = false"
              @drop.prevent="
                dragging = false;
                !busy &&
                  !imported &&
                  !pendingConfirmation &&
                  onFileDrop($event)
              "
            >
              <div class="upload-icon">
                <v-icon size="36">
                  mdi-cloud-upload-outline
                </v-icon>
              </div>

              <div class="upload-title">
                Drag and drop your Excel file here
              </div>

              <div class="upload-subtitle">
                or click to browse files
              </div>

              <span class="file-format">
                XLSX · Maximum 5 MB · 500 questions
              </span>
            </div>

            <!-- ============ SELECTED FILE ============ -->
            <div v-else class="selected-file">
              <div class="selected-file-icon">
                <v-icon size="30">
                  mdi-file-excel
                </v-icon>
              </div>

              <div class="selected-file-content">
                <div class="selected-file-name">
                  {{ selectedFile.name }}
                </div>

                <div class="selected-file-size">
                  {{ formatFileSize(selectedFile.size) }}
                </div>
              </div>

              <v-btn
                icon
                aria-label="Remove file"
                class="file-remove"
                :disabled="
                  busy || imported || pendingConfirmation
                "
                @click="removeFile"
              >
                <v-icon>
                  mdi-close-circle-outline
                </v-icon>
              </v-btn>
            </div>

            <!-- Hidden file input -->
            <input
              ref="fileInput"
              type="file"
              accept=".xlsx"
              class="d-none"
              :disabled="
                busy || imported || pendingConfirmation
              "
              @change="
                !busy &&
                  !imported &&
                  !pendingConfirmation &&
                  onFileSelected($event)
              "
            >

            <!-- ============ UPLOAD ACTIONS ============ -->
            <div class="upload-actions mt-4">
              <v-btn
                text
                class="cancel-btn"
                :disabled="
                  busy ||
                    imported ||
                    pendingConfirmation ||
                    !selectedFile
                "
                @click="removeFile"
              >
                Clear file
              </v-btn>

              <v-spacer />

              <v-btn
                class="primary-btn"
                :loading="previewing"
                :disabled="
                  busy ||
                    imported ||
                    pendingConfirmation ||
                    !selectedFile
                "
                @click="previewQuestions"
              >
                <v-icon left size="18">
                  mdi-table-eye
                </v-icon>

                Preview questions
              </v-btn>
            </div>

            <!-- Preview loading -->
            <div v-if="previewing" class="muted mt-3">
              Checking your questions. Please wait...
            </div>
          </v-card-text>
        </v-card>

        <!-- ============ 3. PREVIEW ============ -->
        <v-card
          v-if="previewData"
          ref="previewCard"
          class="panel-card mb-5"
          flat
        >
          <div class="card-head">
            <span class="card-icon tone-violet">
              <v-icon size="22">
                mdi-table-check
              </v-icon>
            </span>

            <div>
              <div class="card-title">
                Review before importing
              </div>
              <div class="card-sub">
                Review your questions and attach optional images
                before confirming the import.
              </div>
            </div>
          </div>

          <v-card-text class="pt-0">
            <!-- Summary tiles -->
            <v-row dense>
              <v-col
                v-for="tile in previewTiles"
                :key="tile.label"
                cols="6"
                sm="3"
              >
                <div class="stat-tile" :class="tile.cls">
                  <v-icon size="20">
                    {{ tile.icon }}
                  </v-icon>

                  <div class="stat-value">
                    {{ tile.value }}
                  </div>

                  <div class="stat-label">
                    {{ tile.label }}
                  </div>
                </div>
              </v-col>
            </v-row>

            <!-- Quiz information from API -->
            <div class="preview-info mt-4">
              <div
                v-for="item in previewQuizInfo"
                :key="item.label"
                class="preview-info-item"
              >
                <span>{{ item.label }}</span>
                <strong>{{ item.value }}</strong>
              </div>
            </div>

            <!-- Import result could not be verified -->
            <v-alert
              v-if="pendingConfirmation && !imported"
              type="warning"
              text
              dense
              class="mt-4 mb-0"
            >
              We couldn’t confirm whether the last import finished. Press
              <strong>Import</strong> again to retry the same batch. If it already went through,
              you’ll be told.
            </v-alert>

            <!-- Expiry -->
            <div
              v-if="!imported"
              class="expiry-notice mt-4"
              :class="{ 'expiry-danger': previewExpired }"
            >
              <v-icon size="18">
                mdi-clock-outline
              </v-icon>

              <span v-if="pendingConfirmation && isExpired">
                Preview expired, but the pending import can still be retried.
              </span>

              <span v-else-if="previewExpired">
                Preview expired. Please preview the file again.
              </span>

              <span v-else>
                Preview expires in {{ expiryLabel }}
              </span>
            </div>

            <!-- Invalid row warning -->
            <v-alert
              v-if="previewSummary.invalid_rows > 0"
              type="warning"
              text
              dense
              class="mt-4 mb-0"
            >
              {{ previewSummary.invalid_rows }}
              {{ previewSummary.invalid_rows === 1 ? 'row is' : 'rows are' }} invalid
              and will be skipped during import. Open a row to see what is wrong.
            </v-alert>

            <!-- ============ QUESTION IMAGE INFORMATION ============ -->
            <div class="image-feature-notice mt-4">
              <div class="image-feature-icon">
                <v-icon size="24">
                  mdi-image-multiple-outline
                </v-icon>
              </div>

              <div class="image-feature-content">
                <strong>Question images (optional)</strong>

                <span>
                  Expand any valid question to upload, replace or remove
                  its image. Images are automatically optimized to WebP.
                </span>
              </div>

              <span class="image-feature-count">
                {{ previewSummary.questions_with_images || 0 }}
                attached
              </span>
            </div>

            <!-- Uncertain image operation -->
            <v-alert
              v-if="imageSyncRequired"
              type="warning"
              text
              dense
              class="mt-4 mb-0"
            >
              The last image operation could not be verified.
              Refresh the image information before importing.

              <v-btn
                small
                outlined
                class="ml-2"
                :loading="refreshingImages"
                :disabled="busy"
                @click="refreshQuestionImages"
              >
                <v-icon left small>
                  mdi-refresh
                </v-icon>

                Refresh images
              </v-btn>
            </v-alert>

            <!-- Search and filter -->
            <div class="preview-toolbar mt-4">
              <div class="filter-tabs" role="group" aria-label="Filter rows">
                <button
                  v-for="filter in previewFilters"
                  :key="filter.value"
                  type="button"
                  class="filter-tab"
                  :class="{
                    'filter-tab--active': rowFilter === filter.value
                  }"
                  :aria-pressed="rowFilter === filter.value"
                  @click="rowFilter = filter.value"
                >
                  {{ filter.label }} ({{ filter.count }})
                </button>
              </div>

              <v-text-field
                v-model="search"
                placeholder="Search questions..."
                prepend-inner-icon="mdi-magnify"
                outlined
                dense
                clearable
                hide-details
                class="dark-field preview-search"
              />
            </div>

            <!-- Preview table -->
            <v-data-table
              :headers="previewHeaders"
              :items="filteredRows"
              :items-per-page="10"
              :item-class="rowClass"
              item-key="row_number"
              show-expand
              single-expand
              class="preview-table mt-3"
              :footer-props="{
                'items-per-page-options': [10, 25, 50],
                'items-per-page-text': 'Rows per page'
              }"
            >
              <template #[`item.question`]="{ item }">
                <div class="table-question">
                  {{ rowData(item).question_text || '—' }}
                </div>
              </template>

              <template #[`item.correct_answer`]="{ item }">
                <span class="answer-tag">
                  {{ rowData(item).correct_answer || '—' }}
                </span>
              </template>

              <template #[`item.difficulty`]="{ item }">
                <span
                  class="difficulty-tag"
                  :class="difficultyClass(rowData(item).difficulty)"
                >
                  {{ capitalize(rowData(item).difficulty) || '—' }}
                </span>
              </template>

              <!-- Question image column -->
              <template #[`item.question_image`]="{ item }">
                <div class="table-image-cell">
                  <template v-if="item.status === 'valid'">
                    <div
                      v-if="rowData(item).question_image"
                      class="table-image-attached"
                    >
                      <img
                        v-if="rowData(item).admin_preview_url"
                        :src="rowData(item).admin_preview_url"
                        class="table-image-thumbnail"
                        alt="Question image"
                        loading="lazy"
                        @error="markImagePreviewUnavailable(item)"
                      >

                      <v-icon
                        v-else
                        size="22"
                        color="success"
                      >
                        mdi-image-check-outline
                      </v-icon>

                      <span>Attached</span>
                    </div>

                    <div v-else class="table-image-empty">
                      <v-icon size="20">
                        mdi-image-plus
                      </v-icon>

                      <span>No image</span>
                    </div>
                  </template>

                  <span v-else class="muted">
                    —
                  </span>
                </div>
              </template>

              <template #[`item.status`]="{ item }">
                <span
                  class="status-tag"
                  :class="item.status === 'valid'
                    ? 'status-valid'
                    : 'status-invalid'"
                >
                  <v-icon size="14">
                    {{ item.status === 'valid'
                      ? 'mdi-check-circle'
                      : 'mdi-alert-circle' }}
                  </v-icon>

                  {{ capitalize(item.status) }}
                </span>
              </template>

              <!-- Expanded question details -->
              <template #expanded-item="{ headers, item }">
                <td
                  :colspan="headers.length"
                  class="expanded-cell"
                >
                  <div class="expanded-question">
                    <div class="expanded-title">
                      Question {{ item.row_number }}
                    </div>

                    <div class="full-question mb-4">
                      {{ rowData(item).question_text || 'Missing question text' }}
                    </div>

                    <!-- ============ QUESTION IMAGE ============ -->
                    <div
                      v-if="item.status === 'valid'"
                      class="question-image-panel mb-4"
                    >
                      <!-- Image section header -->
                      <div class="question-image-header">
                        <div class="question-image-heading">
                          <v-icon size="22">
                            mdi-image-outline
                          </v-icon>

                          <div>
                            <div class="question-image-title">
                              Question image
                            </div>

                            <div class="question-image-subtitle">
                              Attach a diagram, illustration or supporting image.
                            </div>
                          </div>
                        </div>

                        <span class="image-optional-tag">
                          Optional
                        </span>
                      </div>

                      <!-- Existing image -->
                      <div
                        v-if="rowData(item).question_image"
                        class="question-image-existing"
                      >
                        <div class="question-image-preview">
                          <img
                            v-if="rowData(item).admin_preview_url"
                            :src="rowData(item).admin_preview_url"
                            alt="Question image preview"
                            @error="markImagePreviewUnavailable(item)"
                          >

                          <div v-else class="image-preview-placeholder">
                            <v-icon size="36">
                              mdi-image-off-outline
                            </v-icon>

                            <span>Image preview unavailable</span>

                            <v-btn
                              small
                              outlined
                              :loading="refreshingImages"
                              :disabled="busy"
                              @click="refreshQuestionImages"
                            >
                              <v-icon left small>
                                mdi-refresh
                              </v-icon>

                              Refresh preview
                            </v-btn>
                          </div>
                        </div>

                        <div class="question-image-details">
                          <div class="image-attached-title">
                            <v-icon size="18" color="success">
                              mdi-check-circle
                            </v-icon>

                            Image attached successfully
                          </div>

                          <div class="question-image-subtitle mt-1">
                            Optimized WebP image
                          </div>

                          <div
                            v-if="!imported"
                            class="question-image-actions mt-3"
                          >
                            <v-btn
                              small
                              outlined
                              class="image-replace-btn"
                              :loading="
                                imageBusyRow === item.row_number &&
                                  imageAction === 'upload'
                              "
                              :disabled="!canEditQuestionImage(item)"
                              @click="openQuestionImagePicker(item)"
                            >
                              <v-icon left size="17">
                                mdi-image-edit-outline
                              </v-icon>

                              Replace
                            </v-btn>

                            <v-btn
                              small
                              outlined
                              color="error"
                              :loading="
                                imageBusyRow === item.row_number &&
                                  imageAction === 'remove'
                              "
                              :disabled="!canEditQuestionImage(item)"
                              @click="requestRemoveQuestionImage(item)"
                            >
                              <v-icon left size="17">
                                mdi-trash-can-outline
                              </v-icon>

                              Remove
                            </v-btn>
                          </div>
                        </div>
                      </div>

                      <!-- No image attached -->
                      <button
                        v-else-if="!imported"
                        type="button"
                        class="question-image-upload-zone"
                        :disabled="!canEditQuestionImage(item)"
                        @click="openQuestionImagePicker(item)"
                      >
                        <v-progress-circular
                          v-if="
                            imageBusyRow === item.row_number &&
                              imageAction === 'upload'
                          "
                          indeterminate
                          size="34"
                          width="3"
                          color="primary"
                        />

                        <div v-else class="question-image-upload-icon">
                          <v-icon size="30">
                            mdi-image-plus-outline
                          </v-icon>
                        </div>

                        <strong>
                          {{
                            imageBusyRow === item.row_number
                              ? 'Uploading image...'
                              : 'Click to upload question image'
                          }}
                        </strong>

                        <span>
                          JPG, JPEG, PNG or WebP
                        </span>

                        <small>
                          Maximum 5 MB · Automatically optimized
                        </small>
                      </button>

                      <div v-else class="question-image-subtitle">
                        No image attached to this question.
                      </div>

                      <!-- Image editing unavailable -->
                      <div
                        v-if="isExpired && !imported"
                        class="question-image-disabled-note mt-3"
                      >
                        <v-icon size="16">
                          mdi-clock-alert-outline
                        </v-icon>

                        This preview has expired. Image editing is disabled.
                      </div>
                    </div>

                    <div
                      v-for="key in rowOptionKeys(item)"
                      :key="key"
                      class="preview-option"
                      :class="{
                        'preview-option--correct':
                          rowData(item).correct_answer === key
                      }"
                    >
                      <span class="option-letter">
                        {{ key }}
                      </span>

                      <span class="option-text">
                        {{ getRowOption(item, key) || 'Missing option' }}
                      </span>

                      <v-icon
                        v-if="rowData(item).correct_answer === key"
                        size="18"
                        color="success"
                      >
                        mdi-check-circle
                      </v-icon>
                    </div>

                    <div
                      v-if="rowData(item).explanation"
                      class="explanation-box mt-3"
                    >
                      <strong>Explanation</strong>

                      <div>
                        {{ rowData(item).explanation }}
                      </div>
                    </div>

                    <div
                      v-if="item.errors && item.errors.length"
                      class="error-box mt-3"
                    >
                      <strong>Validation errors</strong>

                      <div
                        v-for="(error, index) in item.errors"
                        :key="index"
                        class="validation-error"
                      >
                        <v-icon size="16" color="error">
                          mdi-alert-circle-outline
                        </v-icon>

                        {{ error }}
                      </div>
                    </div>
                  </div>
                </td>
              </template>

              <template #no-data>
                <div class="table-empty">
                  No rows match your filter or search.
                </div>
              </template>
            </v-data-table>

            <!-- Confirm import -->
            <div class="import-footer mt-5">
              <div>
                <div class="import-footer-title">
                  {{ imported
                    ? 'Import completed'
                    : `${previewSummary.valid_rows} questions ready` }}
                </div>

                <div class="card-sub">
                  {{ imported
                    ? 'Your quiz has been created.'
                    : 'Invalid questions will not be saved.' }}
                </div>
              </div>

              <v-btn
                v-if="!imported"
                class="success-btn"
                :disabled="!canImport || busy"
                :loading="importing"
                @click="confirmDialog = true"
              >
                <v-icon left size="18">
                  mdi-database-import-outline
                </v-icon>

                Import {{ previewSummary.valid_rows }} questions
              </v-btn>

              <v-btn
                v-else
                class="primary-btn"
                @click="goToQuizzes"
              >
                View manual quizzes
              </v-btn>
            </div>
          </v-card-text>
        </v-card>
      </v-col>
    </v-row>

    <!-- ============ CONFIRM DIALOG ============ -->
    <v-dialog
      v-model="confirmDialog"
      max-width="460"
      :persistent="importing"
    >
      <v-card class="dialog-card">
        <v-card-text class="confirm-body">
          <div class="confirm-icon">
            <v-icon size="36">
              mdi-database-import-outline
            </v-icon>
          </div>

          <div class="dialog-title">
            Confirm question import
          </div>

          <p class="dialog-description">
            You are about to import
            {{ previewSummary.valid_rows || 0 }} questions
            into the selected question bank.
          </p>

          <div class="confirm-summary">
            <div>
              <span>Valid questions</span>
              <strong class="text-green">
                {{ previewSummary.valid_rows || 0 }}
              </strong>
            </div>

            <div>
              <span>Skipped questions</span>
              <strong class="text-red">
                {{ previewSummary.invalid_rows || 0 }}
              </strong>
            </div>

            <div>
              <span>Questions with images</span>

              <strong>
                {{ previewSummary.questions_with_images || 0 }}
              </strong>
            </div>

            <div>
              <span>Questions without images</span>

              <strong>
                {{
                  Math.max(
                    0,
                    Number(previewSummary.valid_rows || 0) -
                      Number(previewSummary.questions_with_images || 0)
                  )
                }}
              </strong>
            </div>
          </div>

          <p class="dialog-description mt-4 mb-0">
            A manual quiz will be created and eligible questions
            will be assigned to quiz levels.
          </p>
        </v-card-text>

        <v-card-actions class="dialog-footer">
          <v-spacer />

          <v-btn
            text
            class="cancel-btn"
            :disabled="importing"
            @click="confirmDialog = false"
          >
            Cancel
          </v-btn>

          <v-btn
            class="success-btn"
            :loading="importing"
            :disabled="!canImport || importing"
            @click="confirmImport"
          >
            Confirm import
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ SUCCESS DIALOG ============ -->
    <v-dialog v-model="successDialog" max-width="480">
      <v-card class="dialog-card">
        <v-card-text class="saved-body">
          <div class="saved-icon">
            <v-icon size="42">
              mdi-check-bold
            </v-icon>
          </div>

          <div class="dialog-title">
            Import completed!
          </div>

          <div class="saved-name">
            {{ importResult.title }}
          </div>

          <p class="dialog-description">
            Your questions have been successfully imported.
          </p>

          <div class="confirm-summary">
            <div>
              <span>Manual Quiz ID</span>
              <strong>{{ importResult.id }}</strong>
            </div>

            <div>
              <span>Imported questions</span>
              <strong class="text-green">
                {{ importResult.imported }}
              </strong>
            </div>

            <div>
              <span>Skipped questions</span>
              <strong class="text-red">
                {{ importResult.skipped }}
              </strong>
            </div>

            <div>
              <span>Created levels</span>
              <strong>{{ importResult.createdLevels }}</strong>
            </div>

            <div>
              <span>Updated levels</span>
              <strong>{{ importResult.updatedLevels }}</strong>
            </div>

            <div>
              <span>Assigned questions</span>
              <strong>{{ importResult.assignedQuestions }}</strong>
            </div>
          </div>

          <v-alert
            v-if="importResult.levelWarning"
            type="warning"
            text
            dense
            class="mt-4 mb-0 text-left"
          >
            {{ importResult.levelWarning }}
          </v-alert>
        </v-card-text>

        <v-card-actions class="dialog-footer">
          <v-btn
            text
            class="cancel-btn"
            @click="goToQuizzes"
          >
            View quizzes
          </v-btn>

          <v-spacer />

          <v-btn
            class="primary-btn"
            @click="resetEverything"
          >
            Import another file
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ QUESTION IMAGE FILE INPUT ============ -->
    <input
      ref="questionImageInput"
      type="file"
      accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
      class="d-none"
      :disabled="busy || imported || pendingConfirmation"
      @change="onQuestionImageSelected"
    >

    <!-- ============ REMOVE QUESTION IMAGE DIALOG ============ -->
    <v-dialog
      v-model="removeImageDialog"
      max-width="420"
      :persistent="imageAction === 'remove'"
    >
      <v-card class="dialog-card">
        <v-card-text class="confirm-body">
          <div class="remove-image-dialog-icon">
            <v-icon size="36" color="error">
              mdi-image-remove-outline
            </v-icon>
          </div>

          <div class="dialog-title">
            Remove question image?
          </div>

          <p class="dialog-description">
            The attached image will be removed from this question.
            The question and its answer options will not be affected.
          </p>
        </v-card-text>

        <v-card-actions class="dialog-footer">
          <v-spacer />

          <v-btn
            text
            :disabled="busy"
            @click="removeImageDialog = false"
          >
            Cancel
          </v-btn>

          <v-btn
            color="error"
            depressed
            :loading="imageAction === 'remove'"
            :disabled="busy || isExpired || imageSyncRequired"
            @click="confirmRemoveQuestionImage"
          >
            <v-icon left size="18">
              mdi-trash-can-outline
            </v-icon>

            Remove image
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ FEEDBACK ============ -->
    <v-snackbar
      v-model="snack.show"
      :color="snack.color"
      :timeout="4000"
      bottom
    >
      {{ snack.text }}
    </v-snackbar>
  </div>
</template>

<style scoped>
/* =========================================
   SIMPLIFIED EXCEL TEMPLATE SECTION
========================================= */

.template-section {
  width: 100%;
}

.template-section .template-link {
  display: flex;
  align-items: center;
  gap: 14px;
  min-height: 96px;
  height: 100%;
  padding: 16px;
  border-radius: 12px;
  text-decoration: none;
  transition:
    border-color 0.2s ease,
    background 0.2s ease,
    transform 0.2s ease;
}

.template-section .template-link:hover {
  border-color: #22c55e;
  transform: translateY(-2px);
}

.template-link--recommended {
  border: 1px solid rgba(34, 197, 94, 0.65) !important;
  background: rgba(34, 197, 94, 0.06) !important;
}

.template-section .template-content {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;
  gap: 4px;
}

.template-section .template-content strong {
  font-size: 14px;
  font-weight: 700;
}

.template-section .template-content span {
  font-size: 12px;
}

.template-section .template-recommended {
  color: var(--ql-green-text, #15803d) !important;
  font-size: 11px !important;
  font-weight: 600;
  margin-top: 2px;
}

.upload-hint {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 12px;
  line-height: 1.6;
  color: var(--ql-muted, #64748b);
}

.upload-hint .v-icon {
  flex-shrink: 0;
  color: var(--ql-accent, #0891b2);
}

.upload-zone {
  min-height: 200px;
}

.upload-zone--disabled {
  opacity: 0.55;
  cursor: not-allowed;
  pointer-events: none;
}

/* Dark mode */

.theme--dark .template-link--recommended {
  background: rgba(34, 197, 94, 0.08) !important;
}

.theme--dark .template-recommended {
  color: #4ade80 !important;
}

.theme--dark .upload-hint {
  color: #94a3b8;
}

/* =========================================
   BULK QUESTION IMAGE MANAGEMENT
========================================= */

/* Image summary tile */

.tile-images {
  border-color: rgba(139, 92, 246, 0.25) !important;
  background: rgba(139, 92, 246, 0.07) !important;
}

.tile-images .v-icon,
.tile-images .stat-value {
  color: var(--ql-violet-text, #7c3aed) !important;
}

/* =========================================
   IMAGE FEATURE NOTICE
========================================= */

.image-feature-notice {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 15px 16px;
  border: 1px solid rgba(139, 92, 246, 0.2);
  border-radius: 12px;
  background: rgba(139, 92, 246, 0.05);
}

.image-feature-icon {
  width: 44px;
  height: 44px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 12px;
  background: rgba(139, 92, 246, 0.12);
}

.image-feature-icon .v-icon {
  color: #8b5cf6;
}

.image-feature-content {
  display: flex;
  flex-direction: column;
  flex: 1;
  min-width: 0;
  gap: 4px;
}

.image-feature-content strong {
  font-size: 13px;
  font-weight: 700;
}

.image-feature-content span {
  font-size: 12px;
  line-height: 1.6;
  color: var(--ql-muted, #64748b);
}

.image-feature-count {
  padding: 6px 10px;
  border-radius: 8px;
  font-size: 11px;
  font-weight: 700;
  white-space: nowrap;
  color: var(--ql-violet-text, #7c3aed);
  background: rgba(139, 92, 246, 0.1);
}

/* =========================================
   PREVIEW TABLE IMAGE COLUMN
========================================= */

.table-image-cell {
  min-width: 100px;
}

.table-image-attached,
.table-image-empty {
  display: flex;
  align-items: center;
  gap: 8px;
  font-size: 11px;
  font-weight: 600;
  white-space: nowrap;
}

.table-image-attached {
  color: var(--ql-green-text, #15803d);
}

.table-image-empty {
  color: var(--ql-muted, #64748b);
}

.table-image-empty .v-icon {
  opacity: 0.65;
}

.table-image-thumbnail {
  display: block;
  width: 40px;
  height: 40px;
  object-fit: contain;
  border-radius: 7px;
  padding: 3px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: #ffffff;
}

/* =========================================
   QUESTION IMAGE PANEL
========================================= */

.question-image-panel {
  padding: 16px;
  border-radius: 12px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  background: rgba(148, 163, 184, 0.035);
}

.question-image-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  margin-bottom: 16px;
}

.question-image-heading {
  display: flex;
  align-items: center;
  gap: 10px;
}

.question-image-heading > .v-icon {
  color: var(--ql-accent, #0891b2);
}

.question-image-title {
  font-size: 14px;
  font-weight: 700;
}

.question-image-subtitle {
  font-size: 12px;
  line-height: 1.5;
  color: var(--ql-muted, #64748b);
}

.image-optional-tag {
  padding: 4px 9px;
  border-radius: 6px;
  font-size: 10px;
  font-weight: 600;
  background: rgba(148, 163, 184, 0.12);
  color: var(--ql-muted, #64748b);
}

/* =========================================
   IMAGE UPLOAD ZONE
========================================= */

.question-image-upload-zone {
  width: 100%;
  min-height: 165px;
  padding: 20px 15px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 7px;
  border: 1.5px dashed rgba(148, 163, 184, 0.55);
  border-radius: 10px;
  background: rgba(148, 163, 184, 0.04);
  color: inherit;
  cursor: pointer;
  transition:
    background 0.2s ease,
    border-color 0.2s ease;
}

.question-image-upload-zone:not(:disabled):hover {
  border-color: var(--ql-accent, #0891b2);
  background: rgba(6, 182, 212, 0.05);
}

.question-image-upload-zone:focus-visible {
  outline: 2px solid var(--ql-accent, #0891b2);
  outline-offset: 3px;
}

.question-image-upload-zone:disabled {
  opacity: 0.55;
  cursor: not-allowed;
}

.question-image-upload-icon {
  width: 52px;
  height: 52px;
  display: flex;
  align-items: center;
  justify-content: center;
  margin-bottom: 3px;
  border-radius: 14px;
  background: rgba(6, 182, 212, 0.1);
}

.question-image-upload-icon .v-icon {
  color: var(--ql-accent, #0891b2);
}

.question-image-upload-zone strong {
  font-size: 13px;
  font-weight: 700;
}

.question-image-upload-zone span {
  font-size: 12px;
  color: var(--ql-muted, #64748b);
}

.question-image-upload-zone small {
  font-size: 11px;
  color: var(--ql-muted, #64748b);
}

/* =========================================
   ATTACHED IMAGE PREVIEW
========================================= */

.question-image-existing {
  display: flex;
  align-items: center;
  gap: 20px;
}

.question-image-preview {
  width: 240px;
  min-height: 150px;
  flex-shrink: 0;
  padding: 10px;
  display: flex;
  align-items: center;
  justify-content: center;
  overflow: hidden;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 10px;
  background: #ffffff;
}

.question-image-preview img {
  display: block;
  max-width: 100%;
  max-height: 300px;
  width: auto;
  height: auto;
  object-fit: contain;
}

.question-image-details {
  flex: 1;
  min-width: 0;
}

.image-attached-title {
  display: flex;
  align-items: center;
  gap: 7px;
  font-size: 13px;
  font-weight: 700;
  color: var(--ql-green-text, #15803d);
}

.question-image-actions {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 8px;
}

.image-replace-btn {
  color: var(--ql-accent, #0891b2) !important;
}

/* =========================================
   IMAGE PREVIEW UNAVAILABLE
========================================= */

.image-preview-placeholder {
  width: 100%;
  min-height: 140px;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  gap: 10px;
  color: #64748b;
  text-align: center;
}

.image-preview-placeholder .v-icon {
  color: #94a3b8;
}

.image-preview-placeholder span {
  font-size: 11px;
}

.question-image-disabled-note {
  display: flex;
  align-items: center;
  gap: 7px;
  color: #d97706;
  font-size: 12px;
}

/* =========================================
   REMOVE IMAGE DIALOG
========================================= */

.remove-image-dialog-icon {
  width: 72px;
  height: 72px;
  margin: 0 auto 18px;
  display: flex;
  align-items: center;
  justify-content: center;
  border-radius: 20px;
  background: rgba(239, 68, 68, 0.1);
}

/* =========================================
   FILTER TABS
========================================= */

.filter-tabs {
  display: flex;
  flex-wrap: wrap;
  gap: 6px;
}

/* =========================================
   DARK MODE
========================================= */

.theme--dark .tile-images {
  background: rgba(139, 92, 246, 0.12) !important;
}

.theme--dark .tile-images .v-icon,
.theme--dark .tile-images .stat-value {
  color: #a78bfa !important;
}

.theme--dark .image-feature-content span,
.theme--dark .question-image-subtitle,
.theme--dark .question-image-upload-zone span,
.theme--dark .question-image-upload-zone small,
.theme--dark .table-image-empty {
  color: #94a3b8;
}

.theme--dark .image-feature-count {
  color: #c4b5fd;
}

.theme--dark .image-attached-title,
.theme--dark .table-image-attached {
  color: #4ade80;
}

/* =========================================
   RESPONSIVE
========================================= */

@media (max-width: 600px) {
  .template-section .template-link {
    min-height: 82px;
    padding: 12px;
    gap: 10px;
  }

  .upload-zone {
    min-height: 180px;
    padding: 24px 12px;
  }

  .upload-hint {
    align-items: flex-start;
  }

  .head-actions {
    width: 100%;
    display: flex;
    flex-wrap: wrap;
    gap: 8px;
  }

  .image-feature-notice {
    flex-wrap: wrap;
    padding: 12px;
    gap: 10px;
  }

  .image-feature-count {
    margin-left: 54px;
  }

  .question-image-panel {
    padding: 12px;
  }

  .question-image-existing {
    flex-direction: column;
    align-items: stretch;
    gap: 14px;
  }

  .question-image-preview {
    width: 100%;
  }

  .question-image-header {
    align-items: flex-start;
  }

  .question-image-upload-zone {
    min-height: 150px;
  }

  .question-image-actions {
    width: 100%;
  }

  .question-image-actions .v-btn {
    flex: 1;
  }
}
</style>

<script>
import { loadGradeSubjects } from '~/utils/gradeSubjects'

const emptyQuiz = () => ({
  title: '',
  topic: '',
  description: '',
  grade_id: null,
  al_stream: null,
  subject_id: null,
  exam_term_id: null,
  lesson_id: null,
  government_exam_id: null,
  government_exam_subject_id: null,
  medium: 'si',
  shuffle_questions: true
})

const emptyImportResult = () => ({
  id: null,
  title: '',
  imported: 0,
  skipped: 0,
  createdLevels: 0,
  updatedLevels: 0,
  assignedQuestions: 0,
  alreadyImported: false,
  levelWarning: ''
})

export default {
  middleware: 'auth',

  data () {
    return {
      // Loading states
      loadingGrades: false,
      loadingSubjects: false,
      loadingTerms: false,
      loadingLessons: false,
      loadingGovernmentExams: false,
      loadingGovernmentSubjects: false,

      previewing: false,
      importing: false,
      imported: false,

      // Prevent outdated API responses
      subjectRequestId: 0,
      termRequestId: 0,
      lessonRequestId: 0,
      governmentExamRequestId: 0,
      governmentSubjectRequestId: 0,

      // Dropdown data
      grades: [],
      subjects: [],
      terms: [],
      lessons: [],
      governmentExams: [],
      governmentExamSubjects: [],

      streamOptions: [
        { text: 'Biological Science', value: 'bio' },
        { text: 'Physical Science / Maths', value: 'maths' },
        { text: 'Technology', value: 'technology' },
        { text: 'Arts', value: 'arts' },
        { text: 'Commerce', value: 'commerce' }
      ],

      mediums: [
        { text: 'Sinhala Medium', value: 'si' },
        { text: 'English Medium', value: 'en' },
        { text: 'Tamil Medium', value: 'ta' }
      ],

      // Quiz configuration
      quiz: emptyQuiz(),

      // File upload
      selectedFile: null,
      dragging: false,

      // Preview
      previewData: null,
      rowFilter: 'all',
      search: '',
      previewFingerprint: null,

      // Question image management
      imageBusyRow: null,
      imageAction: null,
      imagePickerRow: null,

      // Image removal
      removeImageDialog: false,
      removeImageRow: null,

      // Image preview synchronization
      refreshingImages: false,
      imageSyncRequired: false,

      // Batch expiry
      now: Date.now(),
      expiryTimer: null,

      // Confirm / success dialogs
      confirmDialog: false,
      successDialog: false,

      importResult: emptyImportResult(),

      // Retain the batch when the import response is uncertain.
      pendingConfirmation: false,

      // Notifications
      snack: {
        show: false,
        text: '',
        color: 'success'
      },

      workflowSteps: [
        {
          title: 'Quiz information',
          description: 'Configure your quiz'
        },
        {
          title: 'Upload Excel',
          description: 'Select your question file'
        },
        {
          title: 'Review questions',
          description: 'Validate and preview'
        },
        {
          title: 'Confirm import',
          description: 'Create the quiz'
        }
      ],

      previewHeaders: [
        {
          text: 'Row',
          value: 'row_number',
          width: '65px'
        },
        {
          text: 'Question',
          value: 'question',
          sortable: false
        },
        {
          text: 'Answer',
          value: 'correct_answer',
          width: '85px',
          sortable: false
        },
        {
          text: 'Difficulty',
          value: 'difficulty',
          width: '100px',
          sortable: false
        },
        {
          text: 'Image',
          value: 'question_image',
          width: '140px',
          sortable: false
        },
        {
          text: 'Status',
          value: 'status',
          width: '100px'
        },
        {
          text: '',
          value: 'data-table-expand',
          width: '45px'
        }
      ],

      importGuidelines: [
        'Use the correct Excel template for your grade.',
        'Keep the original column headings unchanged.',
        'Use one question per Excel row.',
        'A/L questions require options A to E.',
        'Other questions require options A to D.',
        'Correct answers must use an option letter.',
        'Difficulty must be easy, medium or hard.',
        'Duplicate questions will be marked invalid.',
        'Only valid rows will be imported.',
        'Maximum 500 questions per import.',
        'Optional question images can be attached after preview.'
      ]
    }
  },

  computed: {
    /* =========================
       GENERAL STATES
    ========================== */

    busy () {
      return (
        this.previewing ||
        this.importing ||
        this.imageBusyRow !== null ||
        this.refreshingImages
      )
    },

    loadingDropdowns () {
      return (
        this.loadingGrades ||
        this.loadingSubjects ||
        this.loadingTerms ||
        this.loadingLessons ||
        this.loadingGovernmentExams ||
        this.loadingGovernmentSubjects
      )
    },

    currentStep () {
      if (this.imported || this.importing) {
        return 4
      }

      if (this.previewData) {
        return 3
      }

      if (this.quizDetailsReady || this.selectedFile) {
        return 2
      }

      return 1
    },

    /* =========================
       GRADE / EXAM TYPE
    ========================== */

    selectedGrade () {
      return this.grades.find(
        grade => Number(grade.id) === Number(this.quiz.grade_id)
      ) || null
    },

    isGovGrade () {
      // Government Exams grade is always ID 10.
      return Number(this.quiz.grade_id) === 10
    },

    isAlGrade () {
      if (!this.selectedGrade || this.isGovGrade) {
        return false
      }

      const category = String(
        this.selectedGrade.category ||
        this.selectedGrade.type ||
        this.selectedGrade.level ||
        ''
      ).toLowerCase()

      const name = String(
        this.selectedGrade.name || ''
      ).toLowerCase()

      return (
        category === 'al' ||
        category === 'a/l' ||
        category.includes('advanced') ||
        /grade\s*(12|13)\b/i.test(name) ||
        name.includes('advanced level') ||
        name.includes('a/l')
      )
    },

    optionKeys () {
      return this.isAlGrade && !this.isGovGrade
        ? ['A', 'B', 'C', 'D', 'E']
        : ['A', 'B', 'C', 'D']
    },

    canSelectSubject () {
      if (!this.quiz.grade_id || this.isGovGrade) {
        return false
      }

      if (this.isAlGrade) {
        return Boolean(this.quiz.al_stream)
      }

      return true
    },

    /* =========================
       ACTUAL DISPLAY NAMES
    ========================== */

    gradeName () {
      return this.selectedGrade
        ? this.selectedGrade.name
        : ''
    },

    governmentExamName () {
      const exam = this.governmentExams.find(
        item =>
          Number(item.id) === Number(this.quiz.government_exam_id)
      )

      return exam ? exam.name : ''
    },

    subjectName () {
      if (this.isGovGrade) {
        const subject = this.governmentExamSubjects.find(
          item =>
            Number(item.id) ===
            Number(this.quiz.government_exam_subject_id)
        )

        return subject ? subject.name : ''
      }

      const subject = this.subjects.find(
        item =>
          Number(item.id) === Number(this.quiz.subject_id)
      )

      return subject ? subject.name : ''
    },

    termName () {
      const term = this.terms.find(
        item =>
          Number(item.id) === Number(this.quiz.exam_term_id)
      )

      return term ? term.name : ''
    },

    lessonName () {
      const lesson = this.lessons.find(
        item =>
          Number(item.id) === Number(this.quiz.lesson_id)
      )

      return lesson ? lesson.title : ''
    },

    mediumName () {
      const medium = this.mediums.find(
        item => item.value === this.quiz.medium
      )

      return medium ? medium.text : ''
    },

    streamName () {
      const stream = this.streamOptions.find(
        item => item.value === this.quiz.al_stream
      )

      return stream ? stream.text : ''
    },

    durationLabel () {
      // The preview API provides the authoritative duration.
      if (
        this.previewData &&
        this.previewData.quiz &&
        this.previewData.quiz.time_limit_minutes != null
      ) {
        return `${this.previewData.quiz.time_limit_minutes} minutes`
      }

      if (!this.selectedGrade) {
        return 'Select a grade'
      }

      const duration = this.selectedGrade.mcq_duration_minutes

      return duration != null
        ? `${duration} minutes`
        : 'Automatic (grade default)'
    },

    /* =========================
       VALIDATION CHECKLIST
    ========================== */

    quizDetailsReady () {
      const q = this.quiz

      if (
        !q.title ||
        !q.title.trim() ||
        !q.grade_id ||
        !q.medium
      ) {
        return false
      }

      if (this.isGovGrade) {
        return Boolean(
          q.government_exam_id &&
          q.government_exam_subject_id
        )
      }

      if (this.isAlGrade && !q.al_stream) {
        return false
      }

      return Boolean(
        q.subject_id &&
        q.exam_term_id &&
        q.lesson_id
      )
    },

    checklist () {
      const q = this.quiz

      const items = [
        {
          label: 'Quiz title',
          done: Boolean(q.title && q.title.trim())
        },
        {
          label: 'Grade selected',
          done: Boolean(q.grade_id)
        }
      ]

      if (this.isGovGrade) {
        items.push(
          {
            label: 'Government exam selected',
            done: Boolean(q.government_exam_id)
          },
          {
            label: 'Exam subject selected',
            done: Boolean(q.government_exam_subject_id)
          }
        )
      } else {
        if (this.isAlGrade) {
          items.push({
            label: 'A/L stream selected',
            done: Boolean(q.al_stream)
          })
        }

        items.push(
          {
            label: 'Subject selected',
            done: Boolean(q.subject_id)
          },
          {
            label: 'Term selected',
            done: Boolean(q.exam_term_id)
          },
          {
            label: 'Lesson selected',
            done: Boolean(q.lesson_id)
          }
        )
      }

      items.push(
        {
          label: 'Medium selected',
          done: Boolean(q.medium)
        },
        {
          label: 'Excel file selected',
          done: Boolean(this.selectedFile)
        },
        {
          label: 'Questions previewed',
          done: Boolean(this.previewData)
        },
        {
          label: 'Valid questions available',
          done: Number(this.previewSummary.valid_rows) > 0
        }
      )

      return items
    },

    /* =========================
       PREVIEW SUMMARY
    ========================== */

    previewSummary () {
      if (!this.previewData || !this.previewData.summary) {
        return {
          total_rows: 0,
          valid_rows: 0,
          invalid_rows: 0,
          questions_with_images: 0,
          can_import: false
        }
      }

      return {
        questions_with_images: 0,
        ...this.previewData.summary
      }
    },

    previewRows () {
      if (
        !this.previewData ||
        !Array.isArray(this.previewData.rows)
      ) {
        return []
      }

      return this.previewData.rows
    },

    previewTiles () {
      return [
        {
          label: 'Total rows',
          value: this.previewSummary.total_rows || 0,
          cls: 'tile-total',
          icon: 'mdi-table-large'
        },
        {
          label: 'Valid rows',
          value: this.previewSummary.valid_rows || 0,
          cls: 'tile-valid',
          icon: 'mdi-check-circle-outline'
        },
        {
          label: 'Invalid rows',
          value: this.previewSummary.invalid_rows || 0,
          cls: 'tile-invalid',
          icon: 'mdi-alert-circle-outline'
        },
        {
          label: 'With images',
          value: this.previewSummary.questions_with_images || 0,
          cls: 'tile-images',
          icon: 'mdi-image-multiple-outline'
        }
      ]
    },

    previewFilters () {
      const valid = Number(
        this.previewSummary.valid_rows || 0
      )

      const withImages = Number(
        this.previewSummary.questions_with_images || 0
      )

      return [
        {
          label: 'All',
          value: 'all',
          count: this.previewSummary.total_rows || 0
        },
        {
          label: 'Valid',
          value: 'valid',
          count: valid
        },
        {
          label: 'Invalid',
          value: 'invalid',
          count: this.previewSummary.invalid_rows || 0
        },
        {
          label: 'With images',
          value: 'with_images',
          count: withImages
        },
        {
          label: 'Without images',
          value: 'without_images',
          count: Math.max(0, valid - withImages)
        }
      ]
    },

    filteredRows () {
      let rows = this.previewRows

      if (this.rowFilter === 'with_images') {
        rows = rows.filter(row =>
          row.status === 'valid' &&
          Boolean(this.rowData(row).question_image)
        )
      } else if (this.rowFilter === 'without_images') {
        rows = rows.filter(row =>
          row.status === 'valid' &&
          !this.rowData(row).question_image
        )
      } else if (this.rowFilter !== 'all') {
        rows = rows.filter(
          row => row.status === this.rowFilter
        )
      }

      const search = String(this.search || '')
        .trim()
        .toLowerCase()

      if (!search) {
        return rows
      }

      return rows.filter((row) => {
        const data = this.rowData(row)

        const options = this.rowOptionKeys(row)
          .map(key => this.getRowOption(row, key))

        const errors = Array.isArray(row.errors)
          ? row.errors
          : []

        const searchableText = [
          row.row_number,
          data.question_text,
          data.correct_answer,
          data.difficulty,
          data.explanation,
          ...options,
          ...errors
        ]
          .filter(value => value != null)
          .join(' ')
          .toLowerCase()

        return searchableText.includes(search)
      })
    },

    /* =========================
       PREVIEW QUIZ INFORMATION
    ========================== */

    previewQuizInfo () {
      if (!this.previewData || !this.previewData.quiz) {
        return []
      }

      const q = this.previewData.quiz

      const items = [
        {
          label: 'Quiz title',
          value: q.title || this.quiz.title
        },
        {
          label: 'Grade',
          value: (q.grade && q.grade.name) ||
            this.gradeName ||
            '—'
        }
      ]

      if (q.quiz_type === 'government' || this.isGovGrade) {
        items.push(
          {
            label: 'Government exam',
            value: this.governmentExamName || '—'
          },
          {
            label: 'Exam subject',
            value: (
              q.government_exam_subject &&
              q.government_exam_subject.name
            ) || this.subjectName || '—'
          }
        )
      } else {
        if (q.al_stream) {
          items.push({
            label: 'A/L stream',
            value: this.streamName || q.al_stream
          })
        }

        items.push(
          {
            label: 'Subject',
            value: (q.subject && q.subject.name) ||
              this.subjectName ||
              '—'
          },
          {
            label: 'Term',
            value: this.termName || '—'
          },
          {
            label: 'Lesson',
            value: (q.lesson && q.lesson.title) ||
              this.lessonName ||
              '—'
          }
        )
      }

      items.push(
        {
          label: 'Medium',
          value: this.mediumName || q.medium
        },
        {
          label: 'Time limit',
          value: q.time_limit_minutes != null
            ? `${q.time_limit_minutes} minutes`
            : this.durationLabel
        },
        {
          label: 'Answer options',
          value: this.previewSummary.option_count ||
            this.optionKeys.length
        },
        {
          label: 'Shuffle questions',
          value: q.shuffle_questions ? 'Enabled' : 'Disabled'
        }
      )

      return items
    },

    /* =========================
       BATCH EXPIRY
    ========================== */

    expiresAt () {
      if (!this.previewData || !this.previewData.expires_at) {
        return null
      }

      const timestamp = Date.parse(this.previewData.expires_at)

      return Number.isFinite(timestamp)
        ? timestamp
        : null
    },

    remainingSeconds () {
      if (!this.expiresAt) {
        return 0
      }

      return Math.max(
        0,
        Math.ceil((this.expiresAt - this.now) / 1000)
      )
    },

    isExpired () {
      if (!this.previewData || this.imported) {
        return false
      }

      return this.remainingSeconds <= 0
    },

    // Expired and nothing pending to retry: a new preview is needed.
    previewExpired () {
      return this.isExpired && !this.pendingConfirmation
    },

    expiryLabel () {
      const minutes = Math.floor(this.remainingSeconds / 60)
      const seconds = this.remainingSeconds % 60

      return `${String(minutes).padStart(2, '0')}:${String(seconds).padStart(2, '0')}`
    },

    canImport () {
      return Boolean(
        this.previewData &&
        this.previewData.batch_id &&
        this.previewData.status === 'previewed' &&
        this.previewSummary.can_import === true &&
        Number(this.previewSummary.valid_rows) > 0 &&
        (!this.isExpired || this.pendingConfirmation) &&
        !this.imported &&
        !this.loadingDropdowns &&
        !this.imageSyncRequired &&
        this.imageBusyRow === null &&
        !this.refreshingImages &&
        this.previewFingerprint === this.buildFingerprint()
      )
    }
  },

  watch: {
    /* =========================
       PREVIEW INVALIDATION
    ========================== */

    quiz: {
      deep: true,

      handler () {
        if (this.previewData && !this.imported) {
          this.invalidatePreview()
        }
      }
    },

    /* =========================
       GRADE CHANGE
    ========================== */

    'quiz.grade_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) {
        return
      }

      this.cancelDropdownRequests()

      this.quiz.al_stream = null
      this.quiz.subject_id = null
      this.quiz.exam_term_id = null
      this.quiz.lesson_id = null
      this.quiz.government_exam_id = null
      this.quiz.government_exam_subject_id = null

      this.subjects = []
      this.terms = []
      this.lessons = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      if (!newValue) {
        return
      }

      this.$nextTick(() => {
        if (
          String(this.quiz.grade_id) !== String(newValue)
        ) {
          return
        }

        if (this.isGovGrade) {
          this.loadGovernmentExams()
        } else if (!this.isAlGrade) {
          this.loadSubjects(newValue)
        }
      })
    },

    /* =========================
       A/L STREAM CHANGE
    ========================== */

    'quiz.al_stream' (newValue, oldValue) {
      if (newValue === oldValue) {
        return
      }

      if (!this.isAlGrade || this.isGovGrade) {
        return
      }

      this.subjectRequestId++
      this.termRequestId++
      this.lessonRequestId++

      this.loadingSubjects = false
      this.loadingTerms = false
      this.loadingLessons = false

      this.quiz.subject_id = null
      this.quiz.exam_term_id = null
      this.quiz.lesson_id = null

      this.subjects = []
      this.terms = []
      this.lessons = []

      if (newValue && this.quiz.grade_id) {
        this.loadSubjects(
          this.quiz.grade_id,
          newValue
        )
      }
    },

    /* =========================
       SCHOOL SUBJECT CHANGE
    ========================== */

    'quiz.subject_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) {
        return
      }

      this.termRequestId++
      this.lessonRequestId++

      this.loadingTerms = false
      this.loadingLessons = false

      this.quiz.exam_term_id = null
      this.quiz.lesson_id = null

      this.terms = []
      this.lessons = []

      if (
        newValue &&
        this.quiz.grade_id &&
        !this.isGovGrade
      ) {
        this.loadTerms()
      }
    },

    /* =========================
       TERM CHANGE
    ========================== */

    'quiz.exam_term_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) {
        return
      }

      this.lessonRequestId++
      this.loadingLessons = false

      this.quiz.lesson_id = null
      this.lessons = []

      if (
        newValue &&
        this.quiz.grade_id &&
        this.quiz.subject_id &&
        !this.isGovGrade
      ) {
        this.loadLessons(
          this.quiz.grade_id,
          this.quiz.subject_id,
          newValue
        )
      }
    },

    /* =========================
       GOVERNMENT EXAM CHANGE
    ========================== */

    'quiz.government_exam_id' (newValue, oldValue) {
      if (String(newValue) === String(oldValue)) {
        return
      }

      this.governmentSubjectRequestId++
      this.loadingGovernmentSubjects = false

      this.quiz.government_exam_subject_id = null
      this.governmentExamSubjects = []

      if (newValue && this.isGovGrade) {
        this.loadGovernmentExamSubjects(newValue)
      }
    }
  },

  async mounted () {
    this.now = Date.now()

    this.expiryTimer = setInterval(() => {
      this.now = Date.now()
    }, 1000)

    await this.loadGrades()
  },

  beforeDestroy () {
    if (this.expiryTimer) {
      clearInterval(this.expiryTimer)
      this.expiryTimer = null
    }

    this.cancelDropdownRequests()
  },

  beforeRouteLeave (to, from, next) {
    if (this.busy || this.pendingConfirmation) {
      this.notify(
        'Please wait until the current operation is completed.',
        'warning'
      )

      next(false)
      return
    }

    next()
  },

  methods: {
    /* =========================
       API RESPONSE HELPERS
    ========================== */

    extractRows (response) {
      let result = response

      // Supports arrays, normal responses and pagination.
      for (let depth = 0; depth < 5; depth++) {
        if (Array.isArray(result)) {
          return result
        }

        if (
          !result ||
          typeof result !== 'object' ||
          result.data === undefined
        ) {
          break
        }

        result = result.data
      }

      return []
    },

    cancelDropdownRequests () {
      this.subjectRequestId++
      this.termRequestId++
      this.lessonRequestId++
      this.governmentExamRequestId++
      this.governmentSubjectRequestId++

      this.loadingSubjects = false
      this.loadingTerms = false
      this.loadingLessons = false
      this.loadingGovernmentExams = false
      this.loadingGovernmentSubjects = false
    },

    /* =========================
       LOAD GRADES
    ========================== */

    async loadGrades () {
      this.loadingGrades = true

      try {
        const response = await this.$axios.$get(
          '/admin/grades'
        )

        this.grades = this.extractRows(response)

        if (!this.grades.length) {
          this.notify(
            'No grades found. Please check the grade API.',
            'error'
          )
        }
      } catch (error) {
        this.handleApiError(
          error,
          'Unable to load grades.'
        )
      } finally {
        this.loadingGrades = false
      }
    },

    /* =========================
       LOAD SCHOOL SUBJECTS
    ========================== */

    async loadSubjects (gradeId, stream = null) {
      if (!gradeId || this.isGovGrade) {
        this.subjects = []
        return
      }

      if (this.isAlGrade && !stream) {
        this.subjects = []
        return
      }

      const requestId = ++this.subjectRequestId

      this.loadingSubjects = true

      try {
        const subjects = await loadGradeSubjects(
          this.$axios,
          gradeId,
          this.isAlGrade ? stream : null
        )

        if (requestId !== this.subjectRequestId) {
          return
        }

        this.subjects = Array.isArray(subjects)
          ? subjects
          : this.extractRows(subjects)
      } catch (error) {
        if (requestId !== this.subjectRequestId) {
          return
        }

        this.subjects = []

        this.handleApiError(
          error,
          'Unable to load subjects.'
        )
      } finally {
        if (requestId === this.subjectRequestId) {
          this.loadingSubjects = false
        }
      }
    },

    /* =========================
       LOAD EXAM TERMS
    ========================== */

    async loadTerms () {
      const requestId = ++this.termRequestId

      this.loadingTerms = true

      try {
        const response = await this.$axios.$get(
          '/admin/exam-terms'
        )

        if (requestId !== this.termRequestId) {
          return
        }

        this.terms = this.extractRows(response)
      } catch (error) {
        if (requestId !== this.termRequestId) {
          return
        }

        this.terms = []

        this.handleApiError(
          error,
          'Unable to load exam terms.'
        )
      } finally {
        if (requestId === this.termRequestId) {
          this.loadingTerms = false
        }
      }
    },

    /* =========================
       LOAD LESSONS
    ========================== */

    async loadLessons (gradeId, subjectId, termId) {
      if (!gradeId || !subjectId || !termId) {
        this.lessons = []
        return
      }

      const requestId = ++this.lessonRequestId

      this.loadingLessons = true

      try {
        const response = await this.$axios.$get(
          '/admin/lessons',
          {
            params: {
              grade_id: gradeId,
              subject_id: subjectId,
              term_id: termId,
              is_active: 1,
              per_page: 100
            }
          }
        )

        if (requestId !== this.lessonRequestId) {
          return
        }

        this.lessons = this.extractRows(response)
      } catch (error) {
        if (requestId !== this.lessonRequestId) {
          return
        }

        this.lessons = []

        this.handleApiError(
          error,
          'Unable to load lessons.'
        )
      } finally {
        if (requestId === this.lessonRequestId) {
          this.loadingLessons = false
        }
      }
    },

    /* =========================
       LOAD GOVERNMENT EXAMS
    ========================== */

    async loadGovernmentExams () {
      const requestId = ++this.governmentExamRequestId

      this.loadingGovernmentExams = true

      try {
        const response = await this.$axios.$get(
          '/admin/government-exams',
          {
            params: {
              is_active: 1,
              per_page: 100
            }
          }
        )

        if (requestId !== this.governmentExamRequestId) {
          return
        }

        this.governmentExams = this.extractRows(response)
      } catch (error) {
        if (requestId !== this.governmentExamRequestId) {
          return
        }

        this.governmentExams = []

        this.handleApiError(
          error,
          'Unable to load government exams.'
        )
      } finally {
        if (requestId === this.governmentExamRequestId) {
          this.loadingGovernmentExams = false
        }
      }
    },

    /* =========================
       LOAD GOVERNMENT SUBJECTS
    ========================== */

    async loadGovernmentExamSubjects (examId) {
      if (!examId) {
        this.governmentExamSubjects = []
        return
      }

      const requestId = ++this.governmentSubjectRequestId

      this.loadingGovernmentSubjects = true

      try {
        const response = await this.$axios.$get(
          '/admin/government-exam-subjects',
          {
            params: {
              government_exam_id: examId,
              is_active: 1,
              per_page: 100
            }
          }
        )

        if (requestId !== this.governmentSubjectRequestId) {
          return
        }

        this.governmentExamSubjects =
          this.extractRows(response)
      } catch (error) {
        if (requestId !== this.governmentSubjectRequestId) {
          return
        }

        this.governmentExamSubjects = []

        this.handleApiError(
          error,
          'Unable to load government exam subjects.'
        )
      } finally {
        if (requestId === this.governmentSubjectRequestId) {
          this.loadingGovernmentSubjects = false
        }
      }
    },

    /* =========================
       FILE SELECTION
    ========================== */

    openFilePicker () {
      if (
        this.busy ||
        this.imported ||
        this.pendingConfirmation
      ) {
        return
      }

      if (this.$refs.fileInput) {
        this.$refs.fileInput.click()
      }
    },

    onFileSelected (event) {
      const file = event.target.files &&
        event.target.files[0]

      if (file) {
        this.setSelectedFile(file)
      }

      this.resetFileInput()
    },

    onFileDrop (event) {
      this.dragging = false

      if (
        this.busy ||
        this.imported ||
        this.pendingConfirmation
      ) {
        return
      }

      const files = event.dataTransfer &&
        event.dataTransfer.files

      if (!files || !files.length) {
        return
      }

      if (files.length > 1) {
        this.notify(
          'Please select only one Excel file.',
          'error'
        )

        return
      }

      this.setSelectedFile(files[0])
    },

    setSelectedFile (file) {
      if (
        this.busy ||
        this.imported ||
        this.pendingConfirmation ||
        !file
      ) {
        return
      }

      if (!/\.xlsx$/i.test(file.name)) {
        this.notify(
          'Please select a valid XLSX Excel file.',
          'error'
        )

        return
      }

      if (!file.size) {
        this.notify(
          'The selected Excel file is empty.',
          'error'
        )

        return
      }

      this.invalidatePreview()

      this.selectedFile = file

      this.notify(
        'Excel file selected successfully.'
      )
    },

    removeFile () {
      if (
        this.busy ||
        this.imported ||
        this.pendingConfirmation
      ) {
        return
      }

      this.selectedFile = null
      this.dragging = false

      this.invalidatePreview()
      this.resetFileInput()
    },

    resetFileInput () {
      if (this.$refs.fileInput) {
        this.$refs.fileInput.value = ''
      }
    },

    formatFileSize (bytes) {
      const size = Number(bytes) || 0

      if (size < 1024) {
        return `${size} B`
      }

      if (size < 1024 * 1024) {
        return `${(size / 1024).toFixed(1)} KB`
      }

      return `${(size / (1024 * 1024)).toFixed(2)} MB`
    },

    /* =========================
       PREVIEW STATE
    ========================== */

    invalidatePreview () {
      if (
        this.importing ||
        this.imported ||
        this.imageBusyRow !== null ||
        this.refreshingImages ||
        this.pendingConfirmation
      ) {
        return
      }

      this.resetQuestionImageState()

      this.previewData = null
      this.previewFingerprint = null
      this.pendingConfirmation = false
      this.rowFilter = 'all'
      this.search = ''
      this.confirmDialog = false
    },

    buildFingerprint () {
      const file = this.selectedFile

      return JSON.stringify({
        quiz: this.quiz,
        file: file
          ? {
            name: file.name,
            size: file.size,
            lastModified: file.lastModified
          }
          : null
      })
    },

    /* =========================
       QUIZ VALIDATION
    ========================== */

    validateQuiz () {
      const q = this.quiz

      if (this.loadingDropdowns) {
        return this.fail(
          'Please wait until the data finishes loading.'
        )
      }

      if (!q.title || !q.title.trim()) {
        return this.fail('Enter the quiz title.')
      }

      if (q.title.trim().length > 255) {
        return this.fail(
          'Quiz title must not exceed 255 characters.'
        )
      }

      if (q.topic && q.topic.trim().length > 255) {
        return this.fail(
          'Topic must not exceed 255 characters.'
        )
      }

      if (!q.grade_id || !this.selectedGrade) {
        return this.fail('Select a valid grade.')
      }

      if (this.isGovGrade) {
        if (!q.government_exam_id) {
          return this.fail(
            'Select a Government Exam.'
          )
        }

        if (!q.government_exam_subject_id) {
          return this.fail(
            'Select a Government Exam subject.'
          )
        }

        const validExam = this.governmentExams.some(
          item =>
            Number(item.id) ===
            Number(q.government_exam_id)
        )

        const validSubject = this.governmentExamSubjects.some(
          item =>
            Number(item.id) ===
            Number(q.government_exam_subject_id)
        )

        if (!validExam || !validSubject) {
          return this.fail(
            'Select a valid Government Exam and subject.'
          )
        }
      } else {
        if (this.isAlGrade && !q.al_stream) {
          return this.fail('Select the A/L stream.')
        }

        if (
          this.isAlGrade &&
          !this.streamOptions.some(
            item => item.value === q.al_stream
          )
        ) {
          return this.fail('Select a valid A/L stream.')
        }

        if (!q.subject_id) {
          return this.fail('Select a subject.')
        }

        if (!q.exam_term_id) {
          return this.fail('Select a term.')
        }

        if (!q.lesson_id) {
          return this.fail('Select a lesson.')
        }

        const validSubject = this.subjects.some(
          item => Number(item.id) === Number(q.subject_id)
        )

        const validTerm = this.terms.some(
          item => Number(item.id) === Number(q.exam_term_id)
        )

        const validLesson = this.lessons.some(
          item => Number(item.id) === Number(q.lesson_id)
        )

        if (!validSubject || !validTerm || !validLesson) {
          return this.fail(
            'Select a valid subject, term and lesson.'
          )
        }
      }

      if (!['si', 'en', 'ta'].includes(q.medium)) {
        return this.fail('Select a valid medium.')
      }

      if (!this.selectedFile) {
        return this.fail('Select an Excel file.')
      }

      return true
    },

    /* =========================
       BUILD PREVIEW FORMDATA
    ========================== */

    buildPreviewFormData () {
      const q = this.quiz
      const formData = new FormData()

      formData.append('title', q.title.trim())

      if (q.topic && q.topic.trim()) {
        formData.append('topic', q.topic.trim())
      }

      if (q.description && q.description.trim()) {
        formData.append(
          'description',
          q.description.trim()
        )
      }

      // Grade is required for both quiz types.
      formData.append(
        'grade_id',
        String(q.grade_id)
      )

      formData.append('medium', q.medium)

      formData.append(
        'shuffle_questions',
        q.shuffle_questions ? '1' : '0'
      )

      if (this.isGovGrade) {
        // Government Exams: no school subject or lesson.
        formData.append(
          'government_exam_subject_id',
          String(q.government_exam_subject_id)
        )
      } else {
        // School quizzes.
        formData.append(
          'subject_id',
          String(q.subject_id)
        )

        formData.append(
          'lesson_id',
          String(q.lesson_id)
        )

        if (this.isAlGrade && q.al_stream) {
          formData.append(
            'al_stream',
            q.al_stream
          )
        }
      }

      // Term and Government Exam ID are used only
      // for frontend filtering.
      // Duration is calculated by the backend.

      formData.append(
        'file',
        this.selectedFile,
        this.selectedFile.name
      )

      return formData
    },

    /* =========================
       PREVIEW API
    ========================== */

    async previewQuestions () {
      if (
        this.busy ||
        this.imported ||
        !this.validateQuiz()
      ) {
        return
      }

      // Avoid replacing a batch whose import result is uncertain.
      if (this.pendingConfirmation) {
        this.notify(
          'Please retry confirmation of the existing batch first.',
          'warning'
        )

        return
      }

      this.invalidatePreview()

      const fingerprint = this.buildFingerprint()
      const formData = this.buildPreviewFormData()

      this.previewing = true

      try {
        const response = await this.$axios.$post(
          '/admin/bulk-questions/preview',
          formData
        )

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          !response.data.batch_id ||
          !response.data.summary ||
          !Array.isArray(response.data.rows)
        ) {
          throw new Error(
            (response && response.message) ||
            'Invalid preview response.'
          )
        }

        // Do not display an outdated preview if the
        // quiz configuration changed during the request.
        if (fingerprint !== this.buildFingerprint()) {
          this.notify(
            'Quiz details changed. Please preview again.',
            'warning'
          )

          return
        }

        this.previewData = response.data
        this.previewFingerprint = fingerprint

        this.rowFilter = 'all'
        this.search = ''
        this.now = Date.now()

        const valid = Number(
          this.previewSummary.valid_rows
        ) || 0

        const invalid = Number(
          this.previewSummary.invalid_rows
        ) || 0

        if (!valid) {
          this.rowFilter = 'invalid'

          this.notify(
            'No valid questions found. Please review the errors.',
            'warning'
          )
        } else {
          this.notify(
            `${valid} valid questions and ${invalid} invalid rows found.`,
            invalid > 0 ? 'warning' : 'success'
          )
        }

        this.$nextTick(() => {
          const card = this.$refs.previewCard

          if (card && card.$el) {
            card.$el.scrollIntoView({
              behavior: 'smooth',
              block: 'start'
            })
          }
        })
      } catch (error) {
        this.handleApiError(
          error,
          'Unable to preview the Excel file.'
        )
      } finally {
        this.previewing = false
      }
    },

    /* =========================
       PREVIEW ROW HELPERS
    ========================== */

    rowData (row) {
      if (!row) {
        return {}
      }

      if (row.data && typeof row.data === 'object') {
        return row.data
      }

      return row
    },

    getRowOption (row, key) {
      const data = this.rowData(row)

      // Valid rows and database duplicate rows
      // use nested options.
      if (
        data.options &&
        data.options[key] !== undefined &&
        data.options[key] !== null
      ) {
        return String(data.options[key])
      }

      // Invalid Excel rows may use flat option fields.
      const flatKey = `option_${key.toLowerCase()}`

      if (
        data[flatKey] !== undefined &&
        data[flatKey] !== null
      ) {
        return String(data[flatKey])
      }

      return ''
    },

    rowOptionKeys (row) {
      const keys = Number(
        this.previewSummary.option_count
      ) === 5
        ? ['A', 'B', 'C', 'D', 'E']
        : ['A', 'B', 'C', 'D']

      // Show an unexpected option E in invalid
      // non-A/L rows so the admin can identify the error.
      if (
        !keys.includes('E') &&
        this.getRowOption(row, 'E').trim() !== ''
      ) {
        keys.push('E')
      }

      return keys
    },

    // Marks invalid rows in the preview table.
    rowClass (item) {
      return item && item.status === 'invalid'
        ? 'row-invalid'
        : ''
    },

    difficultyClass (difficulty) {
      const value = String(difficulty || '')
        .toLowerCase()

      if (['easy', 'medium', 'hard'].includes(value)) {
        return `difficulty-${value}`
      }

      return 'difficulty-unknown'
    },

    capitalize (text) {
      const value = String(text || '')

      return value
        ? value.charAt(0).toUpperCase() + value.slice(1)
        : ''
    },

    /* =========================
       QUESTION IMAGE MANAGEMENT
    ========================== */

    canEditQuestionImage (row) {
      return Boolean(
        row &&
        row.status === 'valid' &&
        this.previewData &&
        this.previewData.batch_id &&
        this.previewData.status === 'previewed' &&
        this.previewFingerprint === this.buildFingerprint() &&
        !this.isExpired &&
        !this.busy &&
        !this.imported &&
        !this.pendingConfirmation &&
        !this.imageSyncRequired &&
        !this.confirmDialog
      )
    },

    findPreviewRow (rowNumber) {
      return this.previewRows.find(
        row =>
          Number(row.row_number) === Number(rowNumber)
      ) || null
    },

    buildQuestionImageEndpoint (rowNumber) {
      return (
        '/admin/bulk-questions/' +
        encodeURIComponent(this.previewData.batch_id) +
        '/rows/' +
        Number(rowNumber) +
        '/image'
      )
    },

    /* =========================
       OPEN IMAGE FILE PICKER
    ========================== */

    openQuestionImagePicker (row) {
      this.now = Date.now()

      if (!this.canEditQuestionImage(row)) {
        return
      }

      this.imagePickerRow = Number(row.row_number)

      const input = this.$refs.questionImageInput

      if (input) {
        input.value = ''
        input.click()
      }
    },

    async onQuestionImageSelected (event) {
      const input = event.target

      const file = input.files &&
        input.files[0]

      const rowNumber = this.imagePickerRow

      input.value = ''
      this.imagePickerRow = null

      if (!file || rowNumber === null) {
        return
      }

      const row = this.findPreviewRow(rowNumber)

      this.now = Date.now()

      if (!this.canEditQuestionImage(row)) {
        this.notify(
          'This question is no longer available for image editing.',
          'warning'
        )

        return
      }

      if (!this.validateQuestionImage(file)) {
        return
      }

      await this.uploadQuestionImage(row, file)
    },

    /* =========================
       VALIDATE IMAGE FILE
    ========================== */

    validateQuestionImage (file) {
      const allowedTypes = [
        'image/jpeg',
        'image/png',
        'image/webp'
      ]

      const validExtension =
        /\.(jpg|jpeg|png|webp)$/i.test(file.name)

      if (
        !validExtension ||
        (file.type && !allowedTypes.includes(file.type))
      ) {
        return this.fail(
          'Select a JPG, JPEG, PNG or WebP image.'
        )
      }

      if (!file.size) {
        return this.fail(
          'The selected image is empty.'
        )
      }

      if (file.size > 5 * 1024 * 1024) {
        return this.fail(
          'Image size must not exceed 5 MB.'
        )
      }

      return true
    },

    /* =========================
       UPLOAD / REPLACE IMAGE
    ========================== */

    async uploadQuestionImage (row, file) {
      this.now = Date.now()

      if (!this.canEditQuestionImage(row)) {
        return
      }

      const batchId = this.previewData.batch_id
      const rowNumber = Number(row.row_number)

      const replacing = Boolean(
        this.rowData(row).question_image
      )

      const endpoint =
        this.buildQuestionImageEndpoint(rowNumber)

      const formData = new FormData()

      formData.append(
        'image',
        file,
        file.name
      )

      this.imageBusyRow = rowNumber
      this.imageAction = 'upload'

      try {
        const response = await this.$axios.$post(
          endpoint,
          formData
        )

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          response.data.batch_id !== batchId ||
          Number(response.data.row_number) !== rowNumber ||
          !response.data.question_image ||
          response.data.has_image !== true ||
          !response.data.summary
        ) {
          throw new Error(
            'Invalid image upload response.'
          )
        }

        this.applyQuestionImageResponse(
          batchId,
          rowNumber,
          response.data
        )

        this.notify(
          replacing
            ? 'Question image replaced successfully.'
            : 'Question image uploaded successfully.',
          'success'
        )
      } catch (error) {
        this.handleQuestionImageError(
          error,
          'Unable to upload question image.'
        )
      } finally {
        this.imageBusyRow = null
        this.imageAction = null
        this.now = Date.now()
      }
    },

    /* =========================
       REQUEST IMAGE REMOVAL
    ========================== */

    requestRemoveQuestionImage (row) {
      this.now = Date.now()

      if (
        !this.canEditQuestionImage(row) ||
        !this.rowData(row).question_image
      ) {
        return
      }

      this.removeImageRow = Number(row.row_number)
      this.removeImageDialog = true
    },

    /* =========================
       REMOVE QUESTION IMAGE
    ========================== */

    async confirmRemoveQuestionImage () {
      this.now = Date.now()

      const row = this.findPreviewRow(
        this.removeImageRow
      )

      if (
        !this.canEditQuestionImage(row) ||
        !this.rowData(row).question_image
      ) {
        this.removeImageDialog = false

        this.notify(
          'This image is no longer available for removal.',
          'warning'
        )

        return
      }

      const batchId = this.previewData.batch_id
      const rowNumber = Number(row.row_number)

      const endpoint =
        this.buildQuestionImageEndpoint(rowNumber)

      this.imageBusyRow = rowNumber
      this.imageAction = 'remove'

      try {
        const response = await this.$axios.$delete(
          endpoint
        )

        if (
          !response ||
          response.success !== true ||
          !response.data ||
          response.data.batch_id !== batchId ||
          Number(response.data.row_number) !== rowNumber ||
          response.data.has_image !== false ||
          response.data.question_image !== null ||
          !response.data.summary
        ) {
          throw new Error(
            'Invalid image removal response.'
          )
        }

        this.applyQuestionImageResponse(
          batchId,
          rowNumber,
          response.data
        )

        this.notify(
          'Question image removed successfully.',
          'success'
        )
      } catch (error) {
        this.handleQuestionImageError(
          error,
          'Unable to remove question image.'
        )
      } finally {
        this.imageBusyRow = null
        this.imageAction = null
        this.removeImageRow = null
        this.removeImageDialog = false
        this.now = Date.now()
      }
    },

    /* =========================
       UPDATE LOCAL PREVIEW
    ========================== */

    applyQuestionImageResponse (
      batchId,
      rowNumber,
      data
    ) {
      if (
        !this.previewData ||
        this.previewData.batch_id !== batchId
      ) {
        return
      }

      const row = this.findPreviewRow(rowNumber)

      if (!row || row.status !== 'valid') {
        throw new Error(
          'Unable to update the preview question.'
        )
      }

      // Vue 2 reactive updates.
      this.$set(row, 'data', {
        ...this.rowData(row),

        question_image:
          data.question_image || null,

        admin_preview_url:
          data.admin_preview_url || null,

        has_image:
          Boolean(data.question_image)
      })

      // Use the backend summary as the source of truth.
      this.$set(this.previewData, 'summary', {
        ...this.previewSummary,
        ...data.summary
      })

      this.imageSyncRequired = false
    },

    /* =========================
       IMAGE PREVIEW ERROR
    ========================== */

    markImagePreviewUnavailable (row) {
      if (!row || !row.data) {
        return
      }

      // Clear only the temporary URL.
      // Never remove the permanent storage path.
      this.$set(
        row.data,
        'admin_preview_url',
        null
      )
    },

    /* =========================
       REFRESH IMAGE INFORMATION
    ========================== */

    async refreshQuestionImages () {
      if (
        this.busy ||
        !this.previewData ||
        !this.previewData.batch_id ||
        this.pendingConfirmation
      ) {
        return
      }

      const batchId = this.previewData.batch_id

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
          !response.data.summary ||
          !Array.isArray(response.data.rows)
        ) {
          throw new Error(
            'Invalid image refresh response.'
          )
        }

        if (
          !this.previewData ||
          this.previewData.batch_id !== batchId
        ) {
          return
        }

        const data = response.data

        const serverRows = new Map(
          data.rows.map(row => [
            Number(row.row_number),
            row
          ])
        )

        // History returns valid rows only.
        // Verify that all local valid rows are present.
        const missingRows = this.previewRows.some(row =>
          row.status === 'valid' &&
          !serverRows.has(Number(row.row_number))
        )

        if (missingRows) {
          throw new Error(
            'Some valid questions could not be synchronized.'
          )
        }

        // Merge image fields without removing invalid rows.
        this.previewRows.forEach((row) => {
          if (row.status !== 'valid') {
            return
          }

          const serverRow = serverRows.get(
            Number(row.row_number)
          )

          const serverData = this.rowData(serverRow)

          this.$set(row, 'data', {
            ...this.rowData(row),

            question_image:
              serverData.question_image || null,

            admin_preview_url:
              serverData.admin_preview_url || null,

            has_image:
              Boolean(serverData.question_image)
          })
        })

        this.$set(this.previewData, 'summary', {
          ...this.previewSummary,
          ...data.summary
        })

        this.$set(
          this.previewData,
          'status',
          data.status
        )

        this.now = Date.now()

        // A different tab may have confirmed the batch.
        if (data.status === 'confirmed' && !this.imported) {
          this.imageSyncRequired = true

          this.notify(
            'This batch has already been confirmed. Check Import History.',
            'warning'
          )

          return
        }

        this.imageSyncRequired = false

        this.notify(
          'Question images refreshed successfully.',
          'success'
        )
      } catch (error) {
        this.handleApiError(
          error,
          'Unable to refresh question images.'
        )
      } finally {
        this.refreshingImages = false
      }
    },

    /* =========================
       IMAGE API ERROR HANDLING
    ========================== */

    handleQuestionImageError (error, defaultMessage) {
      const status = error && error.response
        ? error.response.status
        : null

      // A timeout or server error may occur after
      // the image was saved or removed.
      if (!status || status >= 500) {
        this.imageSyncRequired = true

        this.notify(
          'Image operation could not be verified. Refresh images before importing.',
          'warning'
        )

        return
      }

      this.handleApiError(
        error,
        defaultMessage
      )
    },

    /* =========================
       RESET IMAGE STATE
    ========================== */

    resetQuestionImageState () {
      this.imageBusyRow = null
      this.imageAction = null
      this.imagePickerRow = null

      this.removeImageDialog = false
      this.removeImageRow = null

      this.refreshingImages = false
      this.imageSyncRequired = false

      if (this.$refs.questionImageInput) {
        this.$refs.questionImageInput.value = ''
      }
    },

    /* =========================
       CONFIRM IMPORT API
    ========================== */

    async confirmImport () {
      if (this.busy || this.imported) {
        return
      }

      this.now = Date.now()

      if (this.isExpired && !this.pendingConfirmation) {
        this.confirmDialog = false

        this.notify(
          'Preview expired. Please preview the file again.',
          'error'
        )

        return
      }

      if (!this.canImport) {
        this.notify(
          'No valid preview is available for import.',
          'error'
        )

        return
      }

      const batchId = this.previewData.batch_id

      this.importing = true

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
          response.data.status !== 'confirmed'
        ) {
          throw new Error(
            (response && response.message) ||
            'Unable to confirm the import.'
          )
        }

        const data = response.data
        const manualQuiz = data.manual_quiz || {}
        const summary = data.summary || {}

        const levelGeneration =
          data.level_generation || null

        const levelData =
          levelGeneration && levelGeneration.data
            ? levelGeneration.data
            : {}

        let levelWarning = ''

        if (data.already_imported) {
          levelWarning =
            'This batch was already imported. Level generation was not repeated.'
        } else if (
          !levelGeneration ||
          levelGeneration.success !== true ||
          levelData.success === false
        ) {
          levelWarning =
            'Questions were imported, but automatic level generation could not be verified.'
        }

        if (!data.manual_quiz_id || !data.manual_quiz) {
          levelWarning =
            'The batch is confirmed, but its manual quiz record could not be retrieved.'
        }

        this.importResult = {
          id: data.manual_quiz_id ||
            manualQuiz.id ||
            null,

          title: manualQuiz.title ||
            this.quiz.title,

          imported: Number(
            summary.imported_questions ||
            manualQuiz.questions_count ||
            manualQuiz.total_questions ||
            0
          ),

          skipped: Number(
            summary.skipped_questions || 0
          ),

          createdLevels: levelGeneration &&
            levelGeneration.success === true
            ? Number(levelData.created_levels || 0)
            : '—',

          updatedLevels: levelGeneration &&
            levelGeneration.success === true
            ? Number(levelData.updated_levels || 0)
            : '—',

          assignedQuestions: levelGeneration &&
            levelGeneration.success === true
            ? Number(levelData.assigned_questions || 0)
            : '—',

          alreadyImported: Boolean(
            data.already_imported
          ),

          levelWarning
        }

        // Lock the imported batch against repeat submissions.
        this.imported = true
        this.pendingConfirmation = false

        this.previewData = {
          ...this.previewData,
          status: 'confirmed',
          confirmed_at: data.confirmed_at,
          summary: {
            ...this.previewSummary,
            ...summary,
            can_import: false
          }
        }

        this.confirmDialog = false
        this.successDialog = true

        this.notify(
          data.already_imported
            ? 'This batch has already been imported.'
            : 'Questions imported successfully.',
          'success'
        )
      } catch (error) {
        const status = error.response
          ? error.response.status
          : null

        this.confirmDialog = false

        if (status === 409) {
          // New duplicate questions appeared after preview.
          this.pendingConfirmation = false
          this.previewFingerprint = null

          this.notify(
            'The question bank changed. Please preview the file again.',
            'warning'
          )
        } else if (status === 422 || status === 404) {
          this.pendingConfirmation = false
          this.previewFingerprint = null

          this.handleApiError(
            error,
            'This batch is no longer available for import.'
          )
        } else if (!status || status >= 500) {
          // The server may have committed the import before
          // the response failed. Retry the SAME batch ID.
          this.pendingConfirmation = true

          this.notify(
            'Import result could not be verified. Retry confirmation using the same batch.',
            'warning'
          )
        } else {
          this.handleApiError(
            error,
            'Unable to import questions.'
          )
        }
      } finally {
        this.importing = false
      }
    },

    /* =========================
       RESET / NAVIGATION
    ========================== */

    resetEverything () {
      if (this.busy) {
        return
      }

      if (this.pendingConfirmation) {
        this.notify(
          'Please verify the pending import before starting over.',
          'warning'
        )

        return
      }

      this.cancelDropdownRequests()
      this.resetQuestionImageState()

      this.imported = false
      this.previewing = false
      this.importing = false

      this.confirmDialog = false
      this.successDialog = false

      this.quiz = emptyQuiz()

      this.subjects = []
      this.terms = []
      this.lessons = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      this.selectedFile = null
      this.dragging = false

      this.previewData = null
      this.previewFingerprint = null
      this.pendingConfirmation = false

      this.rowFilter = 'all'
      this.search = ''

      this.importResult = emptyImportResult()

      this.resetFileInput()

      this.notify(
        'Ready for a new question import.',
        'info'
      )

      this.$nextTick(() => {
        window.scrollTo({
          top: 0,
          behavior: 'smooth'
        })
      })
    },

    goToQuizzes () {
      if (this.busy) {
        return
      }

      this.successDialog = false

      this.$router.push(
        '/questions/manual-quizzes'
      )
    },

    /* =========================
       FEEDBACK
    ========================== */

    notify (text, color = 'success') {
      this.snack = {
        show: true,
        text,
        color
      }
    },

    fail (message) {
      this.notify(message, 'error')
      return false
    },

    handleApiError (error, defaultMessage) {
      const response = error && error.response
        ? error.response
        : null

      const data = response && response.data
        ? response.data
        : null

      if (
        response &&
        response.status === 422 &&
        data &&
        data.errors
      ) {
        const messages = Object.values(data.errors)
          .reduce((all, item) => {
            return all.concat(item)
          }, [])

        this.notify(
          messages.join(' ') ||
          data.message ||
          defaultMessage,
          'error'
        )

        return
      }

      if (response && response.status === 429) {
        this.notify(
          'Too many requests. Please wait a moment and try again.',
          'warning'
        )

        return
      }

      if (response && response.status === 403) {
        this.notify(
          'You do not have permission to import questions.',
          'error'
        )

        return
      }

      if (response && response.status === 401) {
        this.notify(
          'Your session has expired. Please sign in again.',
          'error'
        )

        return
      }

      this.notify(
        (data && data.message) ||
        (!response && error && error.message) ||
        defaultMessage,
        'error'
      )
    }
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
.page-subtitle { color: #94A3B8; font-size: 14px; line-height: 1.5; max-width: 640px; margin: 6px 0 0; }
.head-actions { display: flex; gap: 10px; flex-wrap: wrap; }
.muted { color: #94A3B8; font-size: 13px; }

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
.success-btn {
  background: #34D399 !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.cancel-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }
.v-btn.v-btn--disabled.primary-btn,
.v-btn.v-btn--disabled.success-btn { opacity: 0.45; }
.v-btn:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

/* ---------- Workflow ---------- */
.workflow {
  display: grid;
  grid-template-columns: repeat(4, 1fr);
  gap: 10px;
  list-style: none;
  padding: 0;
  margin: 0;
}
.workflow-step {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 12px;
  background: rgba(17, 25, 45, 0.5);
}
.step-number {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 32px;
  height: 32px;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.14);
  color: #94A3B8;
  font-size: 13px;
  font-weight: 700;
}
.step-number .v-icon { color: inherit !important; }
.step-text { min-width: 0; }
.step-title { color: #94A3B8; font-size: 13.5px; font-weight: 600; line-height: 1.25; }
.step-sub { color: #64748B; font-size: 12px; margin-top: 1px; }
.workflow-step.step-active { border-color: rgba(34, 211, 238, 0.5); background: rgba(34, 211, 238, 0.07); }
.workflow-step.step-active .step-number { background: #22D3EE; color: #0B1120; }
.workflow-step.step-active .step-title { color: #F1F5F9; }
.workflow-step.step-done .step-number { background: rgba(52, 211, 153, 0.2); color: #34D399; }
.workflow-step.step-done .step-title { color: #CBD5E1; }
@media (max-width: 960px) { .workflow { grid-template-columns: repeat(2, 1fr); } }
@media (max-width: 520px) { .workflow { grid-template-columns: 1fr; } }

/* ---------- Cards ---------- */
.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
}
.card-head { display: flex; align-items: center; gap: 12px; padding: 16px 20px; }
.card-icon { display: inline-flex; align-items: center; justify-content: center; width: 38px; height: 38px; border-radius: 10px; flex: 0 0 auto; }
.card-icon .v-icon { color: inherit !important; }
.card-icon.tone-cyan   { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.card-icon.tone-green  { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.card-icon.tone-violet { background: rgba(139, 92, 246, 0.14); color: #A78BFA; }
.card-icon.tone-amber  { background: rgba(245, 158, 11, 0.14); color: #FBBF24; }
.card-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 600; font-size: 16px; }
.card-sub { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }

.form-fieldset { border: 0; padding: 0; margin: 0; min-width: 0; }
.group-title { color: #CBD5E1; font-size: 13px; font-weight: 700; margin: 4px 0 10px; }
.group-hint { color: #94A3B8; font-size: 12.5px; margin: -4px 0 12px; }

/* ---------- Fields ---------- */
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
.dark-field.v-input--is-disabled { opacity: 0.6; }

::v-deep .v-menu__content .v-list { background: #0F1729 !important; }
::v-deep .v-menu__content .v-list-item__title { color: #E2E8F0 !important; }
::v-deep .v-menu__content .v-list-item--active { background: rgba(34, 211, 238, 0.12) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: rgba(255, 255, 255, 0.05) !important; }

.switch-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  height: 40px;
  padding: 0 12px;
  border: 1px solid rgba(148, 163, 184, 0.25);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.03);
}
.switch-title { color: #E2E8F0; font-size: 13px; font-weight: 600; line-height: 1.2; }
.switch-sub { color: #64748B; font-size: 11px; }

/* ---------- Upload ---------- */
.template-notice {
  display: flex;
  align-items: flex-start;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(34, 211, 238, 0.25);
  border-radius: 10px;
  background: rgba(34, 211, 238, 0.06);
  color: #E2E8F0;
  font-size: 14px;
}
.template-notice strong { color: #F1F5F9; }
.notice-text { color: #94A3B8; font-size: 13px; line-height: 1.5; margin-top: 2px; }

.upload-zone {
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  min-height: 170px;
  padding: 22px;
  border: 1px dashed rgba(148, 163, 184, 0.35);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
  text-align: center;
  cursor: pointer;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.upload-zone:hover,
.upload-zone:focus-visible,
.upload-zone--active { border-color: #22D3EE; background: rgba(34, 211, 238, 0.05); outline: none; }
.upload-zone--disabled { opacity: 0.5; pointer-events: none; }
.upload-icon { color: #22D3EE; }
.upload-icon .v-icon { color: inherit !important; }
.upload-title { color: #E2E8F0; font-size: 15px; font-weight: 600; margin-top: 8px; }
.upload-subtitle { color: #94A3B8; font-size: 13px; margin-top: 2px; }
.file-format {
  margin-top: 12px;
  padding: 3px 12px;
  border-radius: 999px;
  background: rgba(148, 163, 184, 0.14);
  color: #CBD5E1;
  font-size: 12px;
  font-weight: 600;
}

.selected-file {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 12px 14px;
  border: 1px solid rgba(52, 211, 153, 0.4);
  border-radius: 12px;
  background: rgba(52, 211, 153, 0.06);
}
.selected-file-icon {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 46px;
  height: 46px;
  border-radius: 10px;
  background: rgba(52, 211, 153, 0.14);
  color: #34D399;
}
.selected-file-icon .v-icon { color: inherit !important; }
.selected-file-content { flex: 1; min-width: 0; }
.selected-file-name { color: #F1F5F9; font-weight: 600; font-size: 14.5px; word-break: break-all; }
.selected-file-size { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }
.file-remove { color: #94A3B8 !important; }
.upload-actions { display: flex; align-items: center; flex-wrap: wrap; gap: 8px; }

/* ---------- Preview ---------- */
.stat-tile {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 14px 16px;
  border-radius: 12px;
  border: 1px solid transparent;
}
.stat-tile .v-icon { color: inherit !important; margin-bottom: 4px; align-self: flex-start; }
.stat-value { font-family: 'Sora', 'Poppins', sans-serif; font-size: 28px; font-weight: 700; line-height: 1.1; }
.stat-label { font-size: 12.5px; font-weight: 600; }
.stat-tile.tile-total   { background: rgba(59, 130, 246, 0.1); border-color: rgba(59, 130, 246, 0.25); color: #60A5FA; }
.stat-tile.tile-valid   { background: rgba(52, 211, 153, 0.1); border-color: rgba(52, 211, 153, 0.25); color: #34D399; }
.stat-tile.tile-invalid { background: rgba(248, 113, 113, 0.1); border-color: rgba(248, 113, 113, 0.25); color: #F87171; }

.preview-info {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(190px, 1fr));
  gap: 10px;
}
.preview-info-item {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 10px 12px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.02);
}
.preview-info-item span { color: #94A3B8; font-size: 12px; }
.preview-info-item strong { color: #F1F5F9; font-size: 13.5px; font-weight: 600; word-break: break-word; }

.expiry-notice {
  display: inline-flex;
  align-items: center;
  gap: 8px;
  padding: 7px 14px;
  border-radius: 999px;
  background: rgba(245, 158, 11, 0.12);
  color: #FBBF24;
  font-size: 13px;
  font-weight: 600;
}
.expiry-notice .v-icon { color: inherit !important; }
.expiry-notice.expiry-danger { background: rgba(248, 113, 113, 0.14); color: #F87171; }

.preview-toolbar { display: flex; align-items: center; justify-content: space-between; flex-wrap: wrap; gap: 12px; }
.filter-tabs {
  display: inline-flex;
  gap: 4px;
  padding: 3px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
}
.filter-tab {
  padding: 7px 14px;
  border: 0;
  border-radius: 8px;
  background: transparent;
  color: #94A3B8;
  font-family: inherit;
  font-size: 13px;
  font-weight: 600;
  cursor: pointer;
}
.filter-tab:hover { color: #E2E8F0; }
.filter-tab:focus-visible { outline: 2px solid #22D3EE; outline-offset: 1px; }
.filter-tab--active { background: rgba(34, 211, 238, 0.14); color: #22D3EE; }
.preview-search { max-width: 300px; min-width: 200px; flex: 1 1 220px; }

.preview-table { background: transparent !important; border: 1px solid rgba(148, 163, 184, 0.12); border-radius: 10px; overflow: hidden; }
.preview-table ::v-deep table { background: transparent; }
.preview-table ::v-deep th {
  background: rgba(148, 163, 184, 0.05) !important;
  color: #94A3B8 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  height: 44px !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
}
.preview-table ::v-deep th .v-icon { color: #94A3B8 !important; }
.preview-table ::v-deep td {
  color: #E2E8F0 !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08) !important;
  font-size: 14px;
  vertical-align: top;
  padding-top: 10px !important;
  padding-bottom: 10px !important;
}
.preview-table ::v-deep td .v-icon { color: #94A3B8; }
.preview-table ::v-deep tbody tr:hover { background: rgba(255, 255, 255, 0.03) !important; }
.preview-table ::v-deep tbody tr.row-invalid { background: rgba(248, 113, 113, 0.05); }
.preview-table ::v-deep tbody tr.row-invalid td:first-child { box-shadow: inset 3px 0 0 #F87171; }
.preview-table ::v-deep .v-data-footer { color: #94A3B8 !important; border-top: 1px solid rgba(148, 163, 184, 0.12) !important; }
.preview-table ::v-deep .v-data-footer .v-icon,
.preview-table ::v-deep .v-select__selection { color: #94A3B8 !important; }

.table-question {
  color: #F1F5F9;
  line-height: 1.5;
  display: -webkit-box;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  overflow: hidden;
  min-width: 220px;
}
.table-empty { padding: 28px 12px; color: #64748B; font-size: 13.5px; text-align: center; }

.answer-tag {
  display: inline-block;
  padding: 2px 10px;
  border-radius: 999px;
  background: rgba(52, 211, 153, 0.12);
  color: #34D399;
  font-size: 12.5px;
  font-weight: 700;
}
.difficulty-tag { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.difficulty-easy    { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.difficulty-medium  { background: rgba(245, 158, 11, 0.16); color: #FBBF24; }
.difficulty-hard    { background: rgba(248, 113, 113, 0.14); color: #F87171; }
.difficulty-unknown { background: rgba(148, 163, 184, 0.14); color: #CBD5E1; }

.status-tag { display: inline-flex; align-items: center; gap: 5px; padding: 3px 10px; border-radius: 999px; font-size: 12.5px; font-weight: 600; }
.status-tag .v-icon { color: inherit !important; }
.status-valid   { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.status-invalid { background: rgba(248, 113, 113, 0.14); color: #F87171; }

.preview-table ::v-deep .expanded-cell,
.expanded-cell { background: rgba(255, 255, 255, 0.02); padding: 0 !important; }
.expanded-question { padding: 16px 20px 20px; max-width: 820px; }
.expanded-title { color: #94A3B8; font-size: 12px; font-weight: 700; letter-spacing: 0.4px; text-transform: uppercase; margin-bottom: 6px; }
.full-question { color: #F1F5F9; font-size: 15px; line-height: 1.7; white-space: pre-wrap; }

.preview-option {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 8px 12px;
  margin-bottom: 8px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 10px;
}
.preview-option--correct { border-color: rgba(52, 211, 153, 0.55); background: rgba(52, 211, 153, 0.08); }
.option-letter {
  flex: 0 0 28px;
  width: 28px;
  height: 28px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  background: rgba(148, 163, 184, 0.18);
  color: #E2E8F0;
  font-size: 12.5px;
  font-weight: 700;
}
.preview-option--correct .option-letter { background: #34D399; color: #052E16; }
.option-text { flex: 1; color: #E2E8F0; font-size: 14px; line-height: 1.5; }

.explanation-box,
.error-box { padding: 12px 14px; border-radius: 10px; font-size: 13.5px; line-height: 1.6; }
.explanation-box { border-left: 3px solid #22D3EE; background: rgba(34, 211, 238, 0.06); color: #CBD5E1; }
.explanation-box strong { color: #22D3EE; display: block; font-size: 12.5px; margin-bottom: 2px; }
.error-box { border-left: 3px solid #F87171; background: rgba(248, 113, 113, 0.08); color: #FCA5A5; }
.error-box strong { color: #F87171; display: block; font-size: 12.5px; margin-bottom: 4px; }
.validation-error { display: flex; align-items: flex-start; gap: 6px; padding: 2px 0; }

.import-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 16px;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
}
.import-footer-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-size: 16px; font-weight: 600; }

/* ---------- Sidebar ---------- */
.sidebar { position: sticky; top: 16px; }
@media (max-width: 1263px) { .sidebar { position: static; } }

.template-link {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 12px 14px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.02);
  text-decoration: none;
  transition: border-color 0.15s ease, background 0.15s ease;
}
.template-link:hover,
.template-link:focus-visible { border-color: #34D399; background: rgba(52, 211, 153, 0.06); outline: none; }
.template-icon {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 42px;
  height: 42px;
  border-radius: 10px;
  background: rgba(52, 211, 153, 0.14);
  color: #34D399;
}
.template-icon .v-icon { color: inherit !important; }
.template-content { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.template-content strong { color: #F1F5F9; font-size: 14px; }
.template-content span { color: #94A3B8; font-size: 12.5px; }
.template-link > .v-icon { color: #94A3B8 !important; }

.summary-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-size: 16px; font-weight: 600; line-height: 1.35; word-break: break-word; }
.summary-meta { display: flex; flex-wrap: wrap; gap: 6px; margin: 10px 0 14px; min-height: 22px; }
.tag { display: inline-block; padding: 2px 10px; border-radius: 999px; font-size: 12px; font-weight: 600; }
.tag-cyan   { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.tag-violet { background: rgba(139, 92, 246, 0.14); color: #A78BFA; }
.tag-green  { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.summary-divider { height: 1px; background: rgba(148, 163, 184, 0.12); margin: 4px 0 14px; }

.checklist-title { color: #94A3B8; font-size: 12px; font-weight: 700; letter-spacing: 0.3px; text-transform: uppercase; margin-bottom: 8px; }
.check-item { display: flex; align-items: center; gap: 8px; padding: 3px 0; color: #94A3B8; font-size: 13px; }
.check-item .v-icon { color: #475569 !important; }
.check-item.done { color: #CBD5E1; }
.check-item.done .v-icon { color: #34D399 !important; }

.guideline-item { display: flex; align-items: flex-start; gap: 8px; padding: 4px 0; color: #CBD5E1; font-size: 13px; line-height: 1.5; }
.guideline-item .v-icon { color: #FBBF24 !important; margin-top: 2px; }

/* ---------- Dialogs ---------- */
.dialog-card { background: #0F1729 !important; border: 1px solid rgba(148, 163, 184, 0.16); border-radius: 14px; }
.confirm-body,
.saved-body { text-align: center; padding: 30px 28px 14px !important; }
.confirm-icon,
.saved-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 68px;
  height: 68px;
  border-radius: 50%;
}
.confirm-icon { background: rgba(34, 211, 238, 0.12); color: #22D3EE; }
.saved-icon { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.confirm-icon .v-icon,
.saved-icon .v-icon { color: inherit !important; }
.dialog-title { color: #F1F5F9; font-family: 'Sora', 'Poppins', sans-serif; font-weight: 700; font-size: 19px; margin-top: 14px; }
.saved-name { color: #22D3EE; font-size: 14px; font-weight: 600; margin-top: 6px; word-break: break-word; }
.dialog-description { color: #94A3B8; font-size: 14px; line-height: 1.6; margin: 10px 0 0; }

.confirm-summary { margin-top: 16px; border: 1px solid rgba(148, 163, 184, 0.14); border-radius: 12px; overflow: hidden; text-align: left; }
.confirm-summary > div { display: flex; align-items: center; justify-content: space-between; gap: 12px; padding: 10px 14px; border-bottom: 1px solid rgba(148, 163, 184, 0.1); }
.confirm-summary > div:last-child { border-bottom: 0; }
.confirm-summary span { color: #94A3B8; font-size: 13.5px; }
.confirm-summary strong { color: #F1F5F9; font-size: 14.5px; }
.confirm-summary .text-green { color: #34D399; }
.confirm-summary .text-red { color: #F87171; }

.dialog-footer { padding: 12px 20px 18px !important; }

@media (prefers-reduced-motion: reduce) {
  .upload-zone,
  .template-link { transition: none; }
}
</style>
