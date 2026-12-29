<template>
  <div class="questions-page">
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-5">
      <div>
        <h1 class="page-title">
          Question bank
        </h1>
        <p class="page-subtitle">
          Review submitted questions, fix them, and approve what students will see.
        </p>
      </div>

      <div class="head-actions">
        <v-btn outlined class="ghost-btn" @click="$router.push('/past-papers/past-paper-questions')">
          <v-icon left size="18">
            mdi-file-document-multiple-outline
          </v-icon>
          Past papers
        </v-btn>

        <v-btn class="create-btn" @click="$router.push('/past-papers/past-paper-entry')">
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Add past paper
        </v-btn>
      </div>
    </div>

    <v-card class="panel-card" flat>
      <!-- ============ STATUS TABS ============ -->
      <v-tabs
        v-model="statusTab"
        background-color="transparent"
        class="status-tabs"
        show-arrows
        @change="onTabChange"
      >
        <v-tab v-for="t in statusTabs" :key="t.label">
          {{ t.label }}
        </v-tab>
      </v-tabs>

      <!-- What the current tab means -->
      <div class="tab-hint" :class="'tab-hint--' + tabHint.tone">
        <v-icon size="18" class="mr-2">
          {{ tabHint.icon }}
        </v-icon>
        {{ tabHint.text }}
      </div>

      <!-- ============ FILTERS ============ -->
      <div class="filter-panel">
        <div class="filter-row">
          <v-text-field
            v-model="search"
            class="dark-field filter-search"
            prepend-inner-icon="mdi-magnify"
            placeholder="Search question text"
            dense
            outlined
            clearable
            hide-details
            @input="onSearchInput"
          />

          <v-select
            v-model="filters.medium"
            class="dark-field filter-select"
            :items="mediumOptions"
            item-text="text"
            item-value="value"
            placeholder="Any medium"
            dense
            outlined
            clearable
            hide-details
            @change="applyFilters"
          />

          <v-select
            v-model="filters.difficulty"
            class="dark-field filter-select"
            :items="difficultyOptions"
            item-text="text"
            item-value="value"
            placeholder="Any difficulty"
            dense
            outlined
            clearable
            hide-details
            @change="applyFilters"
          />

          <v-spacer />

          <span class="result-count">
            {{ totalQuestions }} {{ totalQuestions === 1 ? 'question' : 'questions' }}
          </span>

          <v-tooltip bottom>
            <template #activator="{ on }">
              <v-btn
                icon
                class="refresh-btn"
                aria-label="Refresh"
                :loading="loading"
                v-on="on"
                @click="loadQuestions"
              >
                <v-icon>mdi-refresh</v-icon>
              </v-btn>
            </template>
            Refresh
          </v-tooltip>
        </div>

        <!-- Browse by curriculum (each step unlocks the next) -->
        <div class="filter-row filter-row--cascade">
          <span class="cascade-label">
            <v-icon size="16" color="var(--ql-faint)" class="mr-1">mdi-sitemap-outline</v-icon>
            Browse by
          </span>

          <!-- Grade Category -->
          <v-select
            v-model="filters.grade_category"
            class="dark-field filter-select filter-select--wide"
            :items="gradeCategoryOptions"
            item-text="text"
            item-value="value"
            placeholder="Grade category"
            dense
            outlined
            clearable
            hide-details
            @change="onGradeCategoryChange"
          />

          <!-- Government Exam Path -->
          <template v-if="isGovGrade">
            <v-icon size="18" color="var(--ql-faint)">
              mdi-chevron-right
            </v-icon>

            <v-select
              v-model="filters.government_exam_category_id"
              class="dark-field filter-select filter-select--wide"
              :items="governmentExamCategories"
              item-text="name"
              item-value="id"
              placeholder="Government exam category"
              dense
              outlined
              clearable
              hide-details
              :loading="loadingGovernmentCategories"
              @change="onGovernmentExamCategoryChange"
            />

            <v-icon size="18" color="var(--ql-faint)">
              mdi-chevron-right
            </v-icon>

            <v-select
              v-model="filters.government_exam_id"
              class="dark-field filter-select filter-select--wide"
              :items="governmentExams"
              item-text="name"
              item-value="id"
              placeholder="Government exam"
              dense
              outlined
              clearable
              hide-details
              :disabled="!filters.government_exam_category_id"
              :loading="loadingGovernmentExams"
              @change="onGovernmentExamChange"
            />

            <v-icon size="18" color="var(--ql-faint)">
              mdi-chevron-right
            </v-icon>

            <v-select
              v-model="filters.government_exam_subject_id"
              class="dark-field filter-select filter-select--wide"
              :items="governmentExamSubjects"
              item-text="name"
              item-value="id"
              placeholder="Exam subject"
              dense
              outlined
              clearable
              hide-details
              :disabled="!filters.government_exam_id"
              :loading="loadingGovernmentSubjects"
              @change="applyFilters"
            />
          </template>

          <!-- School Path -->
          <template v-else-if="filters.grade_category">
            <v-icon size="18" color="var(--ql-faint)">
              mdi-chevron-right
            </v-icon>

            <v-select
              v-model="filters.grade_id"
              class="dark-field filter-select"
              :items="filteredGrades"
              item-text="name"
              item-value="id"
              placeholder="Grade"
              dense
              outlined
              clearable
              hide-details
              @change="onGradeChange"
            />

            <v-icon size="18" color="var(--ql-faint)">
              mdi-chevron-right
            </v-icon>

            <v-select
              v-model="filters.subject_id"
              class="dark-field filter-select"
              :items="subjects"
              item-text="name"
              item-value="id"
              placeholder="Subject"
              dense
              outlined
              clearable
              hide-details
              :disabled="!filters.grade_id"
              :loading="loadingSubjects"
              @change="onSubjectChange"
            />

            <v-icon size="18" color="var(--ql-faint)">
              mdi-chevron-right
            </v-icon>

            <v-select
              v-model="filters.term_id"
              class="dark-field filter-select"
              :items="terms"
              item-text="name"
              item-value="id"
              placeholder="Term"
              dense
              outlined
              clearable
              hide-details
              :loading="loadingTerms"
              :disabled="!filters.grade_id || !filters.subject_id"
              @change="onTermChange"
            />

            <v-icon size="18" color="var(--ql-faint)">
              mdi-chevron-right
            </v-icon>

            <v-select
              v-model="filters.lesson_id"
              class="dark-field filter-select filter-select--wide"
              :items="lessons"
              item-text="title"
              item-value="id"
              placeholder="Lesson"
              dense
              outlined
              clearable
              hide-details
              :loading="loadingLessons"
              :disabled="!filters.grade_id || !filters.subject_id || !filters.term_id"
              @change="applyFilters"
            />
          </template>
        </div>

        <!-- What is currently applied -->
        <div v-if="activeFilterChips.length" class="chips-row">
          <span class="chips-label">Filtered by</span>

          <v-chip
            v-for="chip in activeFilterChips"
            :key="chip.key"
            small
            close
            class="filter-chip"
            @click:close="removeFilter(chip.key)"
          >
            <span class="chip-key">{{ chip.label }}:</span>
            {{ chip.text }}
          </v-chip>

          <v-btn text small class="clear-btn" @click="clearFilters">
            Clear all
          </v-btn>
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="questions"
        :loading="loading"
        loading-text="Loading questions…"
        :server-items-length="totalQuestions"
        :options.sync="tableOptions"
        :footer-props="{ 'items-per-page-options': [10, 20, 50, 100], 'items-per-page-text': 'Questions per page' }"
        :item-class="rowClass"
        class="dark-table"
        @click:row="openDetail"
      >
        <!-- Image thumbnail -->
        <template #item.image="{ item }">
          <button
            v-if="item.question_image_url"
            type="button"
            class="thumb"
            title="Preview image"
            @click.stop="openImagePreview(item.question_image_url)"
          >
            <img
              :src="item.question_image_url"
              alt="Question image"
              loading="lazy"
              @error="onThumbError"
            >
          </button>
        </template>

        <template #item.question_text="{ item }">
          <div class="question-cell">
            <div class="question-text">
              {{ item.question_text }}
            </div>
            <div class="answer-line">
              <v-icon x-small color="var(--ql-green-text)">
                mdi-check-circle
              </v-icon>
              <span>Answer: {{ item.correct_answer }}. {{ item.correct_option_text || 'N/A' }}</span>
            </div>
          </div>
        </template>

        <template #item.grade_subject="{ item }">
          <div class="grade-subject">
            <span class="grade-name" :title="gradeLabel(item)">{{ gradeLabel(item) }}</span>
            <span class="subject-name" :title="subjectLabel(item)">{{ subjectLabel(item) }}</span>
          </div>
        </template>

        <template #item.medium="{ item }">
          <span class="medium-text">{{ getMediumShort(item.quiz_language) }}</span>
        </template>

        <template #item.difficulty="{ item }">
          <span class="difficulty" :class="getDifficultyClass(item.difficulty)">
            <span class="dot" />
            {{ capitalize(item.difficulty) }}
          </span>
        </template>

        <template #item.review_status="{ item }">
          <span class="status-pill" :class="getReviewStatusClass(item.review_status)">
            {{ getReviewStatusLabel(item.review_status) }}
          </span>
        </template>

        <template #item.actions="{ item }">
          <div class="row-actions">
            <!-- One-click approve -->
            <v-tooltip v-if="item.review_status !== 'approved'" bottom>
              <template #activator="{ on }">
                <v-btn
                  icon
                  small
                  class="act-approve"
                  aria-label="Approve question"
                  :loading="approvingId === item.id"
                  :disabled="approvingId === item.id"
                  v-on="on"
                  @click.stop="approveQuestion(item)"
                >
                  <v-icon small>
                    mdi-check
                  </v-icon>
                </v-btn>
              </template>
              Approve
            </v-tooltip>

            <v-tooltip bottom>
              <template #activator="{ on }">
                <v-btn
                  icon
                  small
                  class="act-edit"
                  aria-label="Edit question"
                  v-on="on"
                  @click.stop="editQuestion(item)"
                >
                  <v-icon small>
                    mdi-pencil-outline
                  </v-icon>
                </v-btn>
              </template>
              Edit
            </v-tooltip>

            <v-menu left offset-y>
              <template #activator="{ on }">
                <v-btn
                  icon
                  small
                  class="act-more"
                  aria-label="More actions"
                  v-on="on"
                  @click.stop
                >
                  <v-icon small>
                    mdi-dots-vertical
                  </v-icon>
                </v-btn>
              </template>
              <v-list dense class="menu-list">
                <v-list-item
                  v-if="item.review_status !== 'rejected'"
                  @click="openRejectDialog(item)"
                >
                  <v-list-item-icon class="mr-3">
                    <v-icon small color="var(--ql-red)">
                      mdi-close
                    </v-icon>
                  </v-list-item-icon>
                  <v-list-item-title>Reject</v-list-item-title>
                </v-list-item>
                <v-list-item
                  v-if="item.review_status === 'rejected' || !item.review_status"
                  @click="openSubmitForReviewDialog(item)"
                >
                  <v-list-item-icon class="mr-3">
                    <v-icon small color="var(--ql-accent)">
                      mdi-send-outline
                    </v-icon>
                  </v-list-item-icon>
                  <v-list-item-title>Send for review</v-list-item-title>
                </v-list-item>
                <v-list-item @click="deleteQuestion(item)">
                  <v-list-item-icon class="mr-3">
                    <v-icon small color="var(--ql-red)">
                      mdi-trash-can-outline
                    </v-icon>
                  </v-list-item-icon>
                  <v-list-item-title>Delete</v-list-item-title>
                </v-list-item>
              </v-list>
            </v-menu>
          </div>
        </template>

        <template #no-data>
          <div class="empty-state">
            <v-icon size="44" color="var(--ql-faint)">
              mdi-text-box-search-outline
            </v-icon>
            <div class="empty-title">
              {{ hasActiveFilters ? 'No questions match these filters' : 'No questions in this stage yet' }}
            </div>
            <div class="empty-text">
              {{ hasActiveFilters ? 'Try removing a filter or searching for something else.' : 'Questions will appear here as they are generated or entered.' }}
            </div>
            <v-btn
              v-if="hasActiveFilters"
              text
              small
              class="clear-btn mt-2"
              @click="clearFilters"
            >
              Clear filters
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ DETAIL DRAWER ============ -->
    <v-navigation-drawer
      v-model="detailDrawer"
      right
      fixed
      temporary
      width="520"
      class="detail-drawer"
    >
      <div v-if="detailLoading" class="pa-10 text-center">
        <v-progress-circular indeterminate color="var(--ql-accent)" />
      </div>

      <div v-else-if="detail" class="drawer-inner">
        <div class="drawer-head">
          <div class="drawer-head-left">
            <span class="status-pill" :class="getReviewStatusClass(detail.review_status)">
              {{ getReviewStatusLabel(detail.review_status) }}
            </span>
            <span class="drawer-id">#{{ detail.id }}</span>
          </div>

          <div class="drawer-head-right">
            <span v-if="detailIndex !== -1" class="drawer-position">
              {{ detailIndex + 1 }} of {{ questions.length }}
            </span>

            <v-tooltip bottom>
              <template #activator="{ on }">
                <v-btn
                  icon
                  small
                  class="act-more"
                  aria-label="Previous question"
                  :disabled="detailIndex <= 0"
                  v-on="on"
                  @click="goToAdjacent(-1)"
                >
                  <v-icon>mdi-chevron-up</v-icon>
                </v-btn>
              </template>
              Previous question
            </v-tooltip>

            <v-tooltip bottom>
              <template #activator="{ on }">
                <v-btn
                  icon
                  small
                  class="act-more"
                  aria-label="Next question"
                  :disabled="detailIndex === -1 || detailIndex >= questions.length - 1"
                  v-on="on"
                  @click="goToAdjacent(1)"
                >
                  <v-icon>mdi-chevron-down</v-icon>
                </v-btn>
              </template>
              Next question
            </v-tooltip>

            <v-btn icon small class="act-more" aria-label="Close" @click="detailDrawer = false">
              <v-icon>mdi-close</v-icon>
            </v-btn>
          </div>
        </div>

        <div class="drawer-body">
          <div class="drawer-meta">
            {{ gradeLabel(detail) }}
            <span class="sep">/</span>
            {{ subjectLabel(detail) }}
            <span class="sep">/</span>
            {{ getMediumLabel(detail.quiz_language) }}
            <span class="sep">/</span>
            {{ capitalize(detail.difficulty) }}
          </div>

          <p class="drawer-question">
            {{ detail.question_text }}
          </p>

          <!-- Question image -->
          <button
            v-if="detail.question_image_url"
            type="button"
            class="drawer-image"
            title="Click to enlarge"
            @click="openImagePreview(detail.question_image_url)"
          >
            <v-img
              :src="detail.question_image_url"
              max-width="100%"
              max-height="280"
              contain
              @error="handleQuestionImageError"
            />
            <span class="drawer-image-hint">
              <v-icon x-small color="#CBD5E1">mdi-magnify-plus-outline</v-icon>
              Enlarge
            </span>
          </button>

          <div
            v-for="opt in sortedDetailOptions"
            :key="opt.id || opt.option_key"
            class="option-row"
            :class="{ 'option-row--correct': opt.option_key === detail.correct_answer }"
          >
            <span class="option-key">{{ opt.option_key }}</span>
            <span class="option-text">{{ opt.option_text }}</span>
            <v-icon
              v-if="opt.option_key === detail.correct_answer"
              small
              color="var(--ql-green-text)"
            >
              mdi-check-circle
            </v-icon>
          </div>

          <div v-if="detail.explanation" class="drawer-section">
            <div class="section-label">
              Explanation
            </div>
            <p class="section-text">
              {{ detail.explanation }}
            </p>
          </div>

          <div
            v-if="detail.review_status === 'rejected' && detail.rejection_reason"
            class="drawer-section reject-note"
          >
            <div class="section-label">
              Rejection reason
            </div>
            <p class="section-text">
              {{ detail.rejection_reason }}
            </p>
          </div>
        </div>

        <div class="drawer-footer">
          <v-btn
            v-if="detail.review_status !== 'approved'"
            depressed
            class="approve-confirm-btn"
            :loading="approvingId === detail.id"
            :disabled="approvingId === detail.id"
            @click="approveQuestion(detail)"
          >
            <v-icon small left>
              mdi-check
            </v-icon>
            Approve
          </v-btn>
          <v-btn
            v-if="detail.review_status === 'rejected' || !detail.review_status"
            depressed
            class="submit-confirm-btn"
            @click="openSubmitForReviewDialog(detail)"
          >
            <v-icon small left>
              mdi-send-outline
            </v-icon>
            Send for review
          </v-btn>
          <v-btn
            v-if="detail.review_status !== 'rejected'"
            outlined
            class="reject-outline-btn"
            @click="openRejectDialog(detail)"
          >
            Reject
          </v-btn>
          <v-spacer />
          <v-tooltip top>
            <template #activator="{ on }">
              <v-btn
                icon
                class="act-edit"
                aria-label="Edit question"
                v-on="on"
                @click="editQuestion(detail)"
              >
                <v-icon>mdi-pencil-outline</v-icon>
              </v-btn>
            </template>
            Edit
          </v-tooltip>
          <v-tooltip top>
            <template #activator="{ on }">
              <v-btn
                icon
                class="act-delete"
                aria-label="Delete question"
                v-on="on"
                @click="deleteQuestion(detail)"
              >
                <v-icon>mdi-trash-can-outline</v-icon>
              </v-btn>
            </template>
            Delete
          </v-tooltip>
        </div>
      </div>
    </v-navigation-drawer>

    <!-- ============ IMAGE PREVIEW ============ -->
    <v-dialog v-model="imagePreview.show" max-width="900">
      <v-card class="dialog-card image-dialog">
        <v-btn
          icon
          class="image-dialog-close"
          aria-label="Close preview"
          @click="imagePreview.show = false"
        >
          <v-icon>mdi-close</v-icon>
        </v-btn>
        <img
          v-if="imagePreview.url"
          :src="imagePreview.url"
          alt="Question image"
          class="image-dialog-img"
        >
      </v-card>
    </v-dialog>

    <!-- ============ EDIT DIALOG ============ -->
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
          <!-- Question -->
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

          <!-- Term & Lesson - Manual Quiz Questions Only -->
          <section v-if="editForm.manual_quiz_id" class="form-section">
            <h3 class="section-title">
              Where it belongs
            </h3>

            <v-row dense class="mt-2">
              <v-col cols="12" md="6">
                <v-select
                  v-model="editForm.term_id"
                  :items="editTerms"
                  item-text="name"
                  item-value="id"
                  label="Term"
                  placeholder="Select term"
                  outlined
                  dense
                  clearable
                  class="dark-field"
                  @change="onEditTermChange"
                />
              </v-col>

              <v-col cols="12" md="6">
                <v-select
                  v-model="editForm.lesson_id"
                  :items="editLessons"
                  item-text="title"
                  item-value="id"
                  label="Lesson"
                  :placeholder="editForm.term_id ? 'Select lesson' : 'Choose a term first'"
                  :disabled="!editForm.term_id"
                  outlined
                  dense
                  clearable
                  class="dark-field"
                />
              </v-col>
            </v-row>
          </section>

          <!-- Image -->
          <section class="form-section">
            <h3 class="section-title">
              Question image <span class="optional">Optional</span>
            </h3>

            <div class="edit-image-box mt-3">
              <div
                v-if="editForm.preview_image || editForm.existing_image"
                class="edit-image-preview"
              >
                <div class="edit-image-caption">
                  {{ editForm.preview_image ? 'New image preview' : 'Current image' }}
                </div>
                <v-img
                  :src="editForm.preview_image || editForm.existing_image"
                  max-width="300"
                  max-height="220"
                  contain
                  class="rounded-lg"
                  @error="handleQuestionImageError"
                />
              </div>

              <v-file-input
                v-model="editForm.image_file"
                label="Upload a new image"
                accept="image/jpeg,image/png,image/jpg,image/webp"
                prepend-icon=""
                prepend-inner-icon="mdi-image-outline"
                outlined
                dense
                show-size
                clearable
                hide-details
                class="dark-field"
                @change="onEditImageSelected"
              />

              <p class="hint-text mt-2 mb-0">
                Choose an image to add or replace the current one. Leave empty to keep it.
              </p>
            </div>
          </section>

          <!-- Options -->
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
              :class="{ 'edit-option--correct': option.option_key === editForm.correct_answer }"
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

              <span v-if="option.option_key === editForm.correct_answer" class="correct-tag">
                Correct
              </span>
            </div>
          </section>

          <!-- Explanation -->
          <section class="form-section">
            <h3 class="section-title">
              Explanation <span class="optional">Optional</span>
            </h3>

            <v-textarea
              v-model="editForm.explanation"
              label="Why is this the right answer?"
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
          <v-btn class="save-btn" :loading="saving" :disabled="saving" @click="updateQuestion">
            Save changes
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE ============ -->
    <v-dialog v-model="deleteDialog" max-width="480" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this question?
        </v-card-title>
        <v-card-text class="dialog-body">
          <div class="quote">
            “{{ truncateText(questionToDelete && questionToDelete.question_text, 100) }}”
          </div>
          <p class="mt-4 mb-0">
            It will be permanently removed. This can’t be undone.
          </p>
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep question
          </v-btn>
          <v-btn class="danger-btn" :loading="deleting" :disabled="deleting" @click="confirmDelete">
            Delete question
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ REJECT ============ -->
    <v-dialog v-model="rejectDialog" max-width="560" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Reject this question
        </v-card-title>
        <v-card-text class="dialog-body">
          <div class="quote">
            “{{ truncateText(rejectTarget && rejectTarget.question_text, 140) }}”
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
          <v-btn text class="cancel-btn" :disabled="processingReview" @click="closeRejectDialog">
            Cancel
          </v-btn>
          <v-btn
            class="reject-confirm-btn"
            :loading="processingReview"
            :disabled="processingReview"
            @click="confirmReject"
          >
            Reject question
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ SEND FOR REVIEW ============ -->
    <v-dialog v-model="submitForReviewDialog" max-width="520" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Send for review
        </v-card-title>
        <v-card-text class="dialog-body">
          <div class="quote">
            “{{ truncateText(submitTarget && submitTarget.question_text, 140) }}”
          </div>
          <p class="mt-4 mb-0">
            This question will go back to the pending review list.
          </p>
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="processingReview" @click="submitForReviewDialog = false">
            Cancel
          </v-btn>
          <v-btn
            class="submit-confirm-btn"
            :loading="processingReview"
            :disabled="processingReview"
            @click="confirmSubmitForReview"
          >
            Send for review
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- Fallback notifications when $toast is not installed -->
    <v-snackbar v-model="snackbar" :color="snackbarColor" timeout="3500" top right>
      {{ snackbarMessage }}
      <template #action="{ attrs }">
        <v-btn text v-bind="attrs" @click="snackbar = false">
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
      saving: false,
      deleting: false,
      processingReview: false,
      approvingId: null,
      requestId: 0,

      snackbar: false,
      snackbarMessage: '',
      snackbarColor: 'success',

      questions: [],
      search: '',
      searchTimeout: null,

      statusTab: 0,
      statusTabs: [
        { label: 'All', value: null },
        { label: 'Pending review', value: 'pending_review' },
        { label: 'Approved', value: 'approved' },
        { label: 'Rejected', value: 'rejected' }
      ],

      filters: {
        grade_category: null,
        grade_id: null,
        subject_id: null,
        term_id: null,
        lesson_id: null,

        government_exam_category_id: null,
        government_exam_id: null,
        government_exam_subject_id: null,

        medium: null,
        difficulty: null,
        review_status: null
      },

      gradeCategoryOptions: [
        { text: 'Scholarship', value: 'primary' },
        { text: 'Ordinary Level', value: 'ol' },
        { text: 'Advanced Level', value: 'al' },
        { text: 'Government Exams', value: 'gov' }
      ],

      grades: [],
      subjects: [],
      terms: [],
      lessons: [],
      termCounts: {},

      governmentExamCategories: [],
      governmentExams: [],
      governmentExamSubjects: [],

      loadingSubjects: false,
      loadingTerms: false,
      loadingLessons: false,
      loadingGovernmentCategories: false,
      loadingGovernmentExams: false,
      loadingGovernmentSubjects: false,

      totalQuestions: 0,

      tableOptions: {
        page: 1,
        itemsPerPage: 20,
        sortBy: ['id'],
        sortDesc: [true]
      },
      previousOptions: {},

      detailDrawer: false,
      detailLoading: false,
      detail: null,

      imagePreview: { show: false, url: '' },

      editTerms: [],
      editLessons: [],

      editDialog: false,
      deleteDialog: false,
      questionToDelete: null,

      rejectDialog: false,
      submitForReviewDialog: false,
      rejectTarget: null,
      submitTarget: null,
      rejectReason: '',

      mediumOptions: [
        { text: 'Sinhala Medium', value: 'si' },
        { text: 'English Medium', value: 'en' },
        { text: 'Tamil Medium', value: 'ta' }
      ],
      difficultyOptions: [
        { text: 'Easy', value: 'easy' },
        { text: 'Medium', value: 'medium' },
        { text: 'Hard', value: 'hard' }
      ],

      editForm: {
        id: null,

        // Manual Quiz relationship
        manual_quiz_id: null,
        grade_id: null,
        subject_id: null,
        term_id: null,
        lesson_id: null,

        // Question details
        question_text: '',
        correct_answer: '',
        medium: 'si',
        difficulty: 'medium',
        explanation: '',

        // Image
        image_file: null,
        existing_image: null,
        preview_image: null,

        // Options
        options: []
      },

      headers: [
        { text: 'ID', value: 'id', width: '70' },
        { text: '', value: 'image', sortable: false, width: '84' },
        { text: 'Question', value: 'question_text' },
        { text: 'Grade / Subject', value: 'grade_subject', sortable: false, width: '190' },
        { text: 'Medium', value: 'medium', sortable: false, width: '95' },
        { text: 'Difficulty', value: 'difficulty', width: '115' },
        { text: 'Review status', value: 'review_status', width: '150' },
        { text: '', value: 'actions', sortable: false, align: 'end', width: '130' }
      ]
    }
  },

  computed: {
    filteredGrades () {
      if (!this.filters.grade_category || this.isGovGrade) {
        return []
      }

      return (this.grades || []).filter((grade) => {
        return String(grade.category || '')
          .toLowerCase()
          .trim() === this.filters.grade_category
      })
    },

    isGovGrade () {
      return this.filters.grade_category === 'gov'
    },

    hasActiveFilters () {
      const f = this.filters

      return !!(
        f.grade_category ||
        f.grade_id ||
        f.subject_id ||
        f.term_id ||
        f.lesson_id ||
        f.government_exam_category_id ||
        f.government_exam_id ||
        f.government_exam_subject_id ||
        f.medium ||
        f.difficulty ||
        f.review_status ||
        (this.search && this.search.trim())
      )
    },

    // Explains, in plain words, what the selected status tab means
    tabHint () {
      const hints = [
        { tone: 'neutral', icon: 'mdi-database-outline', text: 'Every question in the bank. Use the tabs to focus on one review stage.' },
        { tone: 'amber', icon: 'mdi-clipboard-clock-outline', text: 'Waiting for your review. Approve a question, or reject it with a reason.' },
        { tone: 'green', icon: 'mdi-check-circle-outline', text: 'Approved questions. Students can see these.' },
        { tone: 'red', icon: 'mdi-undo-variant', text: 'Rejected questions. Edit them, then send them for review again.' }
      ]
      return hints[this.statusTab] || hints[0]
    },

    // Chips that show exactly which filters are applied (status is shown by the tabs)
    activeFilterChips () {
      const f = this.filters
      const chips = []

      const nameFrom = (list, id, field = 'name') => {
        const found = (list || []).find(item => Number(item.id) === Number(id))
        return found ? found[field] : `#${id}`
      }

      if (this.search && this.search.trim()) {
        chips.push({ key: 'search', label: 'Search', text: `"${this.search.trim()}"` })
      }

      if (f.grade_category) {
        const category = this.gradeCategoryOptions.find(
          item => item.value === f.grade_category
        )

        chips.push({
          key: 'grade_category',
          label: 'Category',
          text: category ? category.text : f.grade_category
        })
      }

      if (f.grade_id) {
        chips.push({ key: 'grade', label: 'Grade', text: nameFrom(this.grades, f.grade_id) })
      }

      if (f.government_exam_category_id) {
        chips.push({
          key: 'gov_category',
          label: 'Exam category',
          text: nameFrom(
            this.governmentExamCategories,
            f.government_exam_category_id
          )
        })
      }

      if (f.government_exam_id) {
        chips.push({ key: 'gov_exam', label: 'Exam', text: nameFrom(this.governmentExams, f.government_exam_id) })
      }

      if (f.government_exam_subject_id) {
        chips.push({ key: 'gov_subject', label: 'Exam subject', text: nameFrom(this.governmentExamSubjects, f.government_exam_subject_id) })
      }

      if (f.subject_id) {
        chips.push({ key: 'subject', label: 'Subject', text: nameFrom(this.subjects, f.subject_id) })
      }

      if (f.term_id) {
        chips.push({ key: 'term', label: 'Term', text: nameFrom(this.terms, f.term_id) })
      }

      if (f.lesson_id) {
        chips.push({ key: 'lesson', label: 'Lesson', text: nameFrom(this.lessons, f.lesson_id, 'title') })
      }

      if (f.medium) {
        chips.push({ key: 'medium', label: 'Medium', text: this.getMediumShort(f.medium) })
      }

      if (f.difficulty) {
        chips.push({ key: 'difficulty', label: 'Difficulty', text: this.capitalize(f.difficulty) })
      }

      return chips
    },

    sortedDetailOptions () {
      if (!this.detail || !this.detail.options) { return [] }
      return [...this.detail.options].sort((a, b) => a.option_key.localeCompare(b.option_key))
    },

    detailIndex () {
      if (!this.detail) { return -1 }
      return this.questions.findIndex(q => q.id === this.detail.id)
    }
  },

  watch: {
    tableOptions: {
      handler (newOptions) {
        if (
          JSON.stringify(newOptions) !==
          JSON.stringify(this.previousOptions)
        ) {
          this.previousOptions = JSON.parse(
            JSON.stringify(newOptions)
          )
          this.loadQuestions()
        }
      },
      deep: true
    }
  },

  mounted () {
    this.loadLookupData()
    this.loadTerms()
    this.loadQuestions()
  },

  beforeDestroy () {
    clearTimeout(this.searchTimeout)

    if (this.editForm && this.editForm.preview_image) {
      URL.revokeObjectURL(this.editForm.preview_image)
    }
  },

  methods: {
    /**
     * Uses $toast when it is installed, otherwise a snackbar.
     */
    notify (type, message) {
      if (this.$toast && typeof this.$toast[type] === 'function') {
        this.$toast[type](message)
        return
      }

      this.snackbarMessage = message
      this.snackbarColor = type === 'error' ? 'error' : 'success'
      this.snackbar = true
    },

    /* ======================= LOOKUP DATA ======================= */

    async loadLookupData () {
      try {
        const response = await this.$axios.get('/public/grades')
        if (response.data.success) {
          this.grades = response.data.data || []
        }
      } catch (error) {
        console.error('Failed to load grades:', error)
        this.notify('error', 'Failed to load grades')
      }
    },

    async loadTerms () {
      this.loadingTerms = true

      try {
        const response = await this.$axios.get('/admin/exam-terms')

        this.terms = response.data.success
          ? (response.data.data || [])
          : []
      } catch (error) {
        console.error('Load terms error:', error)
        this.terms = []
        this.notify('error', 'Unable to load terms')
      } finally {
        this.loadingTerms = false
      }
    },

    /* ---- Grade Category change ---- */

    async onGradeCategoryChange (category) {
      this.filters.grade_id = null
      this.filters.subject_id = null
      this.filters.term_id = null
      this.filters.lesson_id = null

      this.filters.government_exam_category_id = null
      this.filters.government_exam_id = null
      this.filters.government_exam_subject_id = null

      this.subjects = []
      this.lessons = []
      this.termCounts = {}

      this.governmentExamCategories = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      this.applyFilters()

      if (category === 'gov') {
        await this.loadGovernmentExamCategories()
      }
    },

    /* ---- School path handlers ---- */

    async onGradeChange (gradeId) {
      this.filters.subject_id = null
      this.filters.term_id = null
      this.filters.lesson_id = null

      this.subjects = []
      this.lessons = []
      this.termCounts = {}

      this.applyFilters()

      if (gradeId && !this.isGovGrade) {
        await this.loadSubjects(gradeId)
      }
    },

    onSubjectChange () {
      this.filters.term_id = null
      this.filters.lesson_id = null

      this.lessons = []
      this.termCounts = {}

      this.applyFilters()
    },

    async onTermChange (termId) {
      this.filters.lesson_id = null
      this.lessons = []

      if (termId && this.filters.grade_id && this.filters.subject_id) {
        await this.loadLessons()
      }

      this.applyFilters()
    },

    async loadSubjects (gradeId) {
      if (!gradeId) { this.subjects = []; return }
      this.loadingSubjects = true
      try {
        const response = await this.$axios.get('/public/subjects', {
          params: { grade_id: gradeId }
        })
        this.subjects = response.data.success ? (response.data.data || []) : []
      } catch (error) {
        console.error('Load subjects error:', error)
        this.subjects = []
        this.notify('error', 'Unable to load subjects')
      } finally {
        this.loadingSubjects = false
      }
    },

    async loadLessons () {
      if (
        !this.filters.grade_id ||
        !this.filters.subject_id ||
        !this.filters.term_id
      ) {
        this.lessons = []
        return
      }

      this.loadingLessons = true

      try {
        const response = await this.$axios.get('/admin/lessons', {
          params: {
            grade_id: this.filters.grade_id,
            subject_id: this.filters.subject_id,
            term_id: this.filters.term_id,
            is_active: 1,
            per_page: 100
          }
        })

        const result = response.data.data

        this.lessons = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data) ? result.data : [])
      } catch (error) {
        console.error('Load lessons error:', error)
        this.lessons = []
        this.notify('error', 'Unable to load lessons')
      } finally {
        this.loadingLessons = false
      }
    },

    /* ---- Government Exam path handlers ---- */

    async loadGovernmentExamCategories () {
      this.loadingGovernmentCategories = true

      try {
        const response = await this.$axios.get(
          '/admin/government-exam-categories',
          {
            params: {
              is_active: 1,
              per_page: 100
            }
          }
        )

        if (!this.isGovGrade) { return }

        const result = response.data.data

        this.governmentExamCategories = Array.isArray(result)
          ? result
          : (result?.data || [])
      } catch (error) {
        console.error('Load exam categories error:', error)

        this.governmentExamCategories = []

        this.notify(
          'error',
          'Unable to load government exam categories'
        )
      } finally {
        this.loadingGovernmentCategories = false
      }
    },

    async onGovernmentExamCategoryChange (categoryId) {
      this.filters.government_exam_id = null
      this.filters.government_exam_subject_id = null

      this.governmentExams = []
      this.governmentExamSubjects = []

      this.applyFilters()

      if (categoryId) {
        await this.loadGovernmentExams(categoryId)
      }
    },

    async loadGovernmentExams (categoryId) {
      if (!categoryId) {
        this.governmentExams = []
        return
      }

      this.loadingGovernmentExams = true

      try {
        const response = await this.$axios.get(
          '/admin/government-exams',
          {
            params: {
              category_id: categoryId,
              is_active: 1,
              per_page: 100
            }
          }
        )

        if (
          !this.isGovGrade ||
          Number(this.filters.government_exam_category_id) !==
          Number(categoryId)
        ) {
          return
        }

        const result = response.data.data

        this.governmentExams = Array.isArray(result)
          ? result
          : (result?.data || [])
      } catch (error) {
        console.error('Load government exams error:', error)

        this.governmentExams = []

        this.notify(
          'error',
          'Unable to load government exams'
        )
      } finally {
        this.loadingGovernmentExams = false
      }
    },

    async onGovernmentExamChange (examId) {
      this.filters.government_exam_subject_id = null
      this.governmentExamSubjects = []

      this.applyFilters()

      if (examId) {
        await this.loadGovernmentExamSubjects(examId)
      }
    },

    async loadGovernmentExamSubjects (examId) {
      if (!examId) { this.governmentExamSubjects = []; return }

      this.loadingGovernmentSubjects = true

      try {
        const response = await this.$axios.get(
          '/admin/government-exam-subjects',
          {
            params: {
              government_exam_id: examId,
              is_active: 1,
              per_page: 100
            }
          }
        )

        const result = response.data.data

        this.governmentExamSubjects = Array.isArray(result)
          ? result
          : (result?.data || [])
      } catch (error) {
        console.error('Load government exam subjects error:', error)

        this.governmentExamSubjects = []

        this.notify(
          'error',
          'Unable to load government exam subjects'
        )
      } finally {
        this.loadingGovernmentSubjects = false
      }
    },

    /* ======================= LOAD QUESTIONS ======================= */

    async loadQuestions () {
      const myRequest = ++this.requestId
      this.loading = true

      try {
        const options = this.tableOptions || {}
        const sortBy = Array.isArray(options.sortBy)
          ? options.sortBy[0]
          : options.sortBy
        const sortDesc = Array.isArray(options.sortDesc)
          ? options.sortDesc[0]
          : options.sortDesc

        const params = {
          page: options.page || 1,
          per_page: options.itemsPerPage || 20,
          sort_by: sortBy || 'id',
          sort_order: sortDesc ? 'desc' : 'asc',
          search: (this.search || '').trim() || undefined
        }

        const f = this.filters

        if (f.grade_category) {
          params.grade_category = f.grade_category
        }

        if (this.isGovGrade) {
          if (f.government_exam_category_id) {
            params.government_exam_category_id =
              f.government_exam_category_id
          }

          if (f.government_exam_id) {
            params.government_exam_id =
              f.government_exam_id
          }

          if (f.government_exam_subject_id) {
            params.government_exam_subject_id =
              f.government_exam_subject_id
          }
        } else {
          if (f.grade_id) {
            params.grade_id = f.grade_id
          }

          if (f.subject_id) {
            params.subject_id = f.subject_id
          }

          if (f.term_id) {
            params.term_id = f.term_id
          }

          if (f.lesson_id) {
            params.lesson_id = f.lesson_id
          }
        }

        if (f.medium) { params.medium = f.medium }
        if (f.difficulty) { params.difficulty = f.difficulty }
        if (f.review_status) { params.review_status = f.review_status }

        const response = await this.$axios.get('/admin/questions', { params })

        if (myRequest !== this.requestId) { return }

        if (response.data.success) {
          const paginated = response.data.data
          this.questions = paginated.data || []
          this.totalQuestions = paginated.total || 0
        } else {
          this.questions = []
          this.totalQuestions = 0
        }
      } catch (error) {
        if (myRequest !== this.requestId) { return }
        console.error('Failed to load questions:', error)
        this.notify(
          'error',
          error.response?.data?.message || 'Failed to load questions'
        )
        this.questions = []
        this.totalQuestions = 0
      } finally {
        if (myRequest === this.requestId) {
          this.loading = false
        }
      }
    },

    /* ======================= APPROVE (ONE-CLICK) ======================= */

    async approveQuestion (question) {
      if (!question || !question.id) { return }
      if (question.review_status === 'approved') { return }
      if (this.approvingId === question.id) { return }

      this.approvingId = question.id

      const rowInList = this.questions.find(q => q.id === question.id)
      const previousStatus = rowInList ? rowInList.review_status : null
      if (rowInList) {
        rowInList.review_status = 'approved'
      }

      try {
        const response = await this.$axios.post(
          `/admin/questions/${question.id}/approve`
        )

        if (!response.data.success) {
          throw new Error(response.data.message || 'Approval failed')
        }

        this.notify(
          'success',
          response.data.message || 'Question approved successfully'
        )

        if (this.detail && this.detail.id === question.id) {
          this.detail.review_status = 'approved'
        }

        const currentTabStatus = this.filters.review_status
        if (currentTabStatus && currentTabStatus !== 'approved') {
          this.questions = this.questions.filter(q => q.id !== question.id)
          this.totalQuestions = Math.max(0, this.totalQuestions - 1)
        } else {
          await this.loadQuestions()
        }
      } catch (error) {
        if (rowInList && previousStatus !== null) {
          rowInList.review_status = previousStatus
        }
        console.error('Failed to approve question:', error)
        this.notify(
          'error',
          error.response?.data?.message || 'Failed to approve question'
        )
      } finally {
        this.approvingId = null
      }
    },

    /* ======================= FILTER HELPERS ======================= */

    onSearchInput () {
      clearTimeout(this.searchTimeout)
      this.searchTimeout = setTimeout(() => this.applyFilters(), 500)
    },

    applyFilters () {
      if (this.tableOptions.page !== 1) {
        this.tableOptions.page = 1
      } else {
        this.loadQuestions()
      }
    },

    onTabChange (index) {
      this.filters.review_status = this.statusTabs[index].value
      this.applyFilters()
    },

    // Removes one applied filter (from the "Filtered by" chips) using the same handlers as the dropdowns
    removeFilter (key) {
      switch (key) {
        case 'search':
          clearTimeout(this.searchTimeout)
          this.search = ''
          this.applyFilters()
          break
        case 'grade_category':
          this.filters.grade_category = null
          this.onGradeCategoryChange(null)
          break
        case 'grade':
          this.filters.grade_id = null
          this.onGradeChange(null)
          break
        case 'gov_category':
          this.filters.government_exam_category_id = null
          this.onGovernmentExamCategoryChange(null)
          break
        case 'gov_exam':
          this.filters.government_exam_id = null
          this.onGovernmentExamChange(null)
          break
        case 'gov_subject':
          this.filters.government_exam_subject_id = null
          this.applyFilters()
          break
        case 'subject':
          this.filters.subject_id = null
          this.onSubjectChange()
          break
        case 'term':
          this.filters.term_id = null
          this.onTermChange(null)
          break
        case 'lesson':
          this.filters.lesson_id = null
          this.applyFilters()
          break
        case 'medium':
          this.filters.medium = null
          this.applyFilters()
          break
        case 'difficulty':
          this.filters.difficulty = null
          this.applyFilters()
          break
        default:
          break
      }
    },

    clearFilters () {
      clearTimeout(this.searchTimeout)

      this.filters = {
        grade_category: null,
        grade_id: null,
        subject_id: null,
        term_id: null,
        lesson_id: null,

        government_exam_category_id: null,
        government_exam_id: null,
        government_exam_subject_id: null,

        medium: null,
        difficulty: null,
        review_status: null
      }

      this.search = ''
      this.statusTab = 0

      this.subjects = []
      this.lessons = []
      this.termCounts = {}

      this.governmentExamCategories = []
      this.governmentExams = []
      this.governmentExamSubjects = []

      this.tableOptions.page = 1

      this.applyFilters()
    },

    /* ======================= DETAIL ======================= */

    async openDetail (row) {
      this.detail = null
      this.detailDrawer = true
      await this.fetchDetail(row.id)
    },

    async fetchDetail (id) {
      this.detailLoading = true
      try {
        const response = await this.$axios.get(`/admin/questions/${id}`)
        if (response.data.success) {
          this.detail = response.data.data
        } else {
          throw new Error('Failed')
        }
      } catch (error) {
        console.error('Failed to load question details:', error)
        this.notify('error', 'Failed to load question details')
        this.detailDrawer = false
      } finally {
        this.detailLoading = false
      }
    },

    async goToAdjacent (direction) {
      const target = this.questions[this.detailIndex + direction]
      if (!target) { return }
      await this.fetchDetail(target.id)
    },

    /* ======================= IMAGES ======================= */

    openImagePreview (url) {
      if (!url) { return }
      this.imagePreview = { show: true, url }
    },

    onThumbError (event) {
      if (event && event.target) {
        event.target.style.display = 'none'
      }
    },

    /* ======================= EDIT ======================= */

    async editQuestion (question) {
      try {
        this.loading = true

        const response = await this.$axios.get(
          `/admin/questions/${question.id}`
        )

        if (!response.data.success) {
          throw new Error('Failed to load question')
        }

        const q = response.data.data
        const manualQuiz = q.manual_quiz || {}

        // Revoke previous preview image URL
        if (this.editForm && this.editForm.preview_image) {
          URL.revokeObjectURL(this.editForm.preview_image)
        }

        // Seed the form. Term will be resolved in loadEditLessons().
        this.editForm = {
          id: q.id,

          manual_quiz_id: q.manual_quiz_id || null,
          grade_id: q.grade_id || manualQuiz.grade_id || null,
          subject_id: q.subject_id || manualQuiz.subject_id || null,

          term_id: null,
          lesson_id: manualQuiz.lesson_id || null,

          question_text: q.question_text || '',

          correct_answer:
            q.correct_answer ||
            q.options?.find(
              option => option.option_text === q.correct_option_text
            )?.option_key || '',

          medium: q.quiz_language || 'si',
          difficulty: q.difficulty || 'medium',
          explanation: q.explanation || '',

          image_file: null,
          existing_image: q.question_image_url || null,
          preview_image: null,

          options: (q.options || [])
            .slice()
            .sort((a, b) => a.option_key.localeCompare(b.option_key))
        }

        // Load dropdown options before opening the dialog
        if (this.editForm.manual_quiz_id) {
          await this.loadEditTerms()
          await this.loadEditLessons()
        }

        this.editDialog = true
      } catch (error) {
        console.error('Failed to load question details:', error)
        console.error('API response:', error.response?.data)

        this.notify(
          'error',
          error.response?.data?.message || 'Failed to load question details'
        )
      } finally {
        this.loading = false
      }
    },

    /* ---- Edit dialog: Term / Lesson loading ---- */

    async loadEditTerms () {
      this.editTerms = []

      try {
        const response = await this.$axios.get('/admin/exam-terms')

        this.editTerms = response.data.success
          ? (response.data.data || [])
          : []
      } catch (error) {
        console.error('Load edit terms error:', error)
        this.editTerms = []
        this.notify('error', 'Unable to load terms')
      }
    },

    async loadEditLessons () {
      this.editLessons = []
      this.editForm.term_id = null

      if (
        !this.editForm.grade_id ||
        !this.editForm.subject_id ||
        !this.editForm.lesson_id
      ) {
        return
      }

      try {
        const response = await this.$axios.get('/admin/lessons', {
          params: {
            grade_id: this.editForm.grade_id,
            subject_id: this.editForm.subject_id,
            is_active: 1,
            per_page: 100
          }
        })

        const result = response.data.data

        const lessons = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data) ? result.data : [])

        this.editLessons = lessons

        // Find the lesson the question is currently linked to
        const selectedLesson = lessons.find(
          lesson => Number(lesson.id) === Number(this.editForm.lesson_id)
        )

        if (!selectedLesson) {
          console.warn(
            '[editQuestion] Selected lesson not found in list:',
            this.editForm.lesson_id
          )
          return
        }

        // `exam_terms` comes from the exam_term_lesson pivot relationship
        const linkedTerms = selectedLesson.exam_terms || []

        if (linkedTerms.length > 0) {
          this.editForm.term_id = Number(linkedTerms[0].id)

          // Reload lessons scoped to the resolved term so the
          // dropdown matches the term selection.
          await this.loadEditLessonsByTerm()
        } else {
          console.warn(
            '[editQuestion] Lesson has no exam_terms linked:',
            selectedLesson.id
          )
        }
      } catch (error) {
        console.error('Load edit lessons error:', error)
        this.editLessons = []
        this.notify('error', 'Unable to load lessons')
      }
    },

    async loadEditLessonsByTerm () {
      if (
        !this.editForm.grade_id ||
        !this.editForm.subject_id ||
        !this.editForm.term_id
      ) {
        return
      }

      try {
        const response = await this.$axios.get('/admin/lessons', {
          params: {
            grade_id: this.editForm.grade_id,
            subject_id: this.editForm.subject_id,
            term_id: this.editForm.term_id,
            is_active: 1,
            per_page: 100
          }
        })

        const result = response.data.data

        this.editLessons = Array.isArray(result)
          ? result
          : (result && Array.isArray(result.data) ? result.data : [])
      } catch (error) {
        console.error('Load lessons by term error:', error)
        this.editLessons = []
      }
    },

    async onEditTermChange (termId) {
      this.editForm.term_id = termId
      this.editForm.lesson_id = null
      this.editLessons = []

      if (termId) {
        await this.loadEditLessonsByTerm()
      }
    },

    onEditImageSelected (file) {
      if (this.editForm.preview_image) {
        URL.revokeObjectURL(this.editForm.preview_image)
        this.editForm.preview_image = null
      }

      if (!file) {
        this.editForm.image_file = null
        return
      }

      this.editForm.image_file = file
      this.editForm.preview_image = URL.createObjectURL(file)
    },

    async updateQuestion () {
      const f = this.editForm

      if (!f.question_text || !f.question_text.trim()) {
        return this.notify('error', 'Question text is required')
      }

      if (!f.correct_answer) {
        return this.notify('error', 'Correct answer is required')
      }

      if (f.options.length !== 4) {
        return this.notify('error', 'Exactly four options are required')
      }

      if (f.options.some(o => !o.option_text || !o.option_text.trim())) {
        return this.notify('error', 'All options must have text')
      }

      this.saving = true

      try {
        const formData = new FormData()

        formData.append('question_text', f.question_text)
        formData.append('correct_answer', f.correct_answer)
        formData.append('quiz_language', f.medium)
        formData.append('difficulty', f.difficulty)
        formData.append('explanation', f.explanation || '')

        // Term / Lesson IDs for Manual Quiz questions
        if (f.manual_quiz_id) {
          formData.append('term_id', f.term_id || '')
          formData.append('lesson_id', f.lesson_id || '')
        }

        formData.append('_method', 'PUT')

        if (f.image_file) {
          formData.append('image', f.image_file)
        }

        f.options.forEach((option, index) => {
          formData.append(
            `options[${index}][id]`,
            String(option.id)
          )

          formData.append(
            `options[${index}][option_text]`,
            option.option_text
          )
        })

        const response = await this.$axios.post(
          `/admin/questions/${f.id}`,
          formData
        )

        if (!response.data.success) {
          throw new Error(response.data.message || 'Update failed')
        }

        this.notify(
          'success',
          response.data.message || 'Question updated successfully'
        )

        const editedId = f.id

        this.closeEditDialog()

        await this.loadQuestions()

        if (
          this.detailDrawer &&
          this.detail &&
          this.detail.id === editedId
        ) {
          await this.fetchDetail(editedId)
        }
      } catch (error) {
        console.error('Failed to update question:', error)

        this.notify(
          'error',
          error.response?.data?.message || 'Failed to update question'
        )
      } finally {
        this.saving = false
      }
    },

    async trySubmitForReviewAfterEdit (questionId) {
      try {
        await this.$axios.post(`/admin/questions/${questionId}/submit-for-review`)
      } catch (error) {
        console.warn(
          'Auto submit-for-review after edit failed:',
          error?.response?.data?.message || error.message
        )
      }
    },

    closeEditDialog () {
      if (this.editForm.preview_image) {
        URL.revokeObjectURL(this.editForm.preview_image)
      }

      this.editDialog = false

      this.editForm = {
        id: null,

        manual_quiz_id: null,
        grade_id: null,
        subject_id: null,
        term_id: null,
        lesson_id: null,

        question_text: '',
        correct_answer: '',
        medium: 'si',
        difficulty: 'medium',
        explanation: '',

        image_file: null,
        existing_image: null,
        preview_image: null,

        options: []
      }

      this.editTerms = []
      this.editLessons = []
    },

    handleQuestionImageError (error) {
      console.error('Question image failed to load:', error)
    },

    /* ======================= DELETE ======================= */

    deleteQuestion (question) {
      this.questionToDelete = question
      this.deleteDialog = true
    },

    async confirmDelete () {
      if (!this.questionToDelete) { return }
      this.deleting = true
      try {
        const response = await this.$axios.delete(`/admin/questions/${this.questionToDelete.id}`)
        if (!response.data.success) { throw new Error('Failed') }

        this.notify('success', response.data.message || 'Question deleted')
        this.deleteDialog = false
        this.questionToDelete = null
        this.detailDrawer = false
        await this.loadQuestions()
      } catch (error) {
        console.error('Failed to delete question:', error)
        this.notify('error', error.response?.data?.message || 'Failed to delete question')
      } finally {
        this.deleting = false
      }
    },

    /* ======================= REVIEW WORKFLOW ======================= */

    async afterReviewAction (targetId) {
      await this.loadQuestions()
      if (this.detailDrawer && this.detail && this.detail.id === targetId) {
        await this.fetchDetail(targetId)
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
      if (!reason) {
        return this.notify('error', 'Add a reason so the author knows what to fix')
      }

      const id = this.rejectTarget.id
      this.processingReview = true
      try {
        const response = await this.$axios.post(
          `/admin/questions/${id}/reject`,
          { rejection_reason: reason }
        )
        if (!response.data.success) { throw new Error('Failed') }

        this.notify('success', response.data.message || 'Question rejected')
        this.closeRejectDialog()
        await this.afterReviewAction(id)
      } catch (error) {
        console.error('Failed to reject question:', error)
        this.notify('error', error.response?.data?.message || 'Failed to reject question')
      } finally {
        this.processingReview = false
      }
    },

    openSubmitForReviewDialog (question) {
      this.submitTarget = question
      this.submitForReviewDialog = true
    },

    async confirmSubmitForReview () {
      if (!this.submitTarget) { return }
      const id = this.submitTarget.id
      this.processingReview = true
      try {
        const response = await this.$axios.post(`/admin/questions/${id}/submit-for-review`)
        if (!response.data.success) { throw new Error('Failed') }

        this.notify('success', response.data.message || 'Question sent for review')
        this.submitForReviewDialog = false
        this.submitTarget = null
        await this.afterReviewAction(id)
      } catch (error) {
        console.error('Failed to submit for review:', error)
        this.notify('error', error.response?.data?.message || 'Failed to send for review')
      } finally {
        this.processingReview = false
      }
    },

    /* ======================= HELPERS ======================= */

    rowClass (item) {
      return this.detailDrawer && this.detail && this.detail.id === item.id
        ? 'row-selected'
        : ''
    },

    gradeLabel (item) {
      return (
        (item.grade && item.grade.name) ||
        (item.government_exam_subject &&
          item.government_exam_subject.government_exam &&
          item.government_exam_subject.government_exam.name) ||
        'N/A'
      )
    },

    subjectLabel (item) {
      return (
        (item.subject && item.subject.name) ||
        (item.government_exam_subject && item.government_exam_subject.name) ||
        'N/A'
      )
    },

    getMediumLabel (value) {
      const m = this.mediumOptions.find(o => o.value === value)
      return m ? m.text : value || 'N/A'
    },

    getMediumShort (value) {
      return this.getMediumLabel(value).replace(' Medium', '')
    },

    capitalize (text) {
      return text ? text.charAt(0).toUpperCase() + text.slice(1) : 'N/A'
    },

    truncateText (text, length) {
      if (!text) { return '' }
      return text.length <= length ? text : text.substring(0, length) + '...'
    },

    getDifficultyClass (difficulty) {
      switch (difficulty && difficulty.toLowerCase()) {
        case 'easy': return 'diff-easy'
        case 'medium': return 'diff-medium'
        case 'hard': return 'diff-hard'
        default: return ''
      }
    },

    getReviewStatusLabel (status) {
      const labels = {
        pending_review: 'Pending review',
        approved: 'Approved',
        rejected: 'Rejected'
      }
      return labels[status] || status || 'Draft'
    },

    getReviewStatusClass (status) {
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
.page-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  flex-wrap: wrap;
}
.page-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle { color: var(--ql-muted); font-size: 14px; line-height: 1.5; max-width: 600px; margin: 6px 0 0; }
.head-actions { display: flex; gap: 10px; flex-wrap: wrap; }

.panel-card {
  box-shadow: var(--ql-shadow) !important;
  background: var(--ql-surface) !important;
  border: 1px solid var(--ql-border);
  border-radius: 14px;
  overflow: hidden;
}

/* ---------- Buttons ---------- */
.create-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.ghost-btn {
  color: var(--ql-text-2) !important;
  border-color: var(--ql-border-strong) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.save-btn {
  background: linear-gradient(90deg, var(--ql-grad-a), var(--ql-grad-b)) !important;
  color: var(--ql-on-accent) !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.cancel-btn { color: var(--ql-muted) !important; text-transform: none; letter-spacing: 0; }
.danger-btn { background: var(--ql-red) !important; color: #fff !important; font-weight: 700; letter-spacing: 0; text-transform: none; }
.approve-confirm-btn { background: var(--ql-green) !important; color: var(--ql-on-accent) !important; font-weight: 700; letter-spacing: 0; text-transform: none; }
.reject-confirm-btn { background: var(--ql-red) !important; color: var(--ql-on-accent) !important; font-weight: 700; letter-spacing: 0; text-transform: none; }
.submit-confirm-btn { background: var(--ql-accent) !important; color: var(--ql-on-accent) !important; font-weight: 700; letter-spacing: 0; text-transform: none; }
.reject-outline-btn {
  color: var(--ql-red) !important;
  border-color: var(--ql-red-border) !important;
  letter-spacing: 0;
  text-transform: none;
  font-weight: 600;
}
.clear-btn { color: var(--ql-accent) !important; text-transform: none; letter-spacing: 0; font-weight: 600; }
.refresh-btn { color: var(--ql-accent) !important; }
.act-approve { color: var(--ql-green-text) !important; }
.act-edit { color: var(--ql-amber-text) !important; }
.act-delete { color: var(--ql-red) !important; }
.act-more { color: var(--ql-muted) !important; }
.v-btn.v-btn--icon:hover { background: var(--ql-hover); }
.v-btn:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }

/* ---------- Tabs + hint ---------- */
.status-tabs { border-bottom: 1px solid var(--ql-border); padding: 0 12px; }
.status-tabs ::v-deep .v-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  font-size: 14px;
  color: var(--ql-muted) !important;
}
.status-tabs ::v-deep .v-tab--active { color: var(--ql-accent) !important; }
.status-tabs ::v-deep .v-tabs-slider { background: var(--ql-accent); }

.tab-hint {
  display: flex;
  align-items: center;
  padding: 10px 20px;
  font-size: 13px;
  border-bottom: 1px solid var(--ql-row-line);
  border-left: 3px solid transparent;
}
.tab-hint .v-icon { color: inherit !important; }
.tab-hint--neutral { background: var(--ql-subtle); color: var(--ql-muted); border-left-color: var(--ql-faint); }
.tab-hint--amber { background: var(--ql-amber-faint); color: var(--ql-amber-text); border-left-color: var(--ql-amber-text); }
.tab-hint--green { background: var(--ql-green-faint); color: var(--ql-green-text); border-left-color: var(--ql-green-text); }
.tab-hint--red { background: var(--ql-red-faint); color: var(--ql-red); border-left-color: var(--ql-red); }

/* ---------- Filters ---------- */
.filter-panel { padding: 14px 16px 12px; border-bottom: 1px solid var(--ql-row-line); }
.filter-row { display: flex; flex-wrap: wrap; align-items: center; gap: 10px; }
.filter-row--cascade {
  margin-top: 12px;
  padding: 10px 12px;
  border: 1px solid var(--ql-row-line);
  border-radius: 10px;
  background: var(--ql-subtle);
}
.cascade-label {
  display: inline-flex;
  align-items: center;
  color: var(--ql-muted);
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0.3px;
  text-transform: uppercase;
  margin-right: 4px;
}
.filter-search { flex: 1 1 240px; max-width: 320px; }
.filter-select { flex: 0 1 160px; min-width: 130px; }
.filter-select--wide { flex-basis: 210px; min-width: 170px; }
.result-count { color: var(--ql-muted); font-size: 12.5px; font-weight: 600; white-space: nowrap; }

.chips-row { display: flex; flex-wrap: wrap; align-items: center; gap: 8px; margin-top: 12px; }
.chips-label { color: var(--ql-faint); font-size: 12px; font-weight: 600; }
.filter-chip { background: var(--ql-accent-soft) !important; color: var(--ql-accent) !important; }
.filter-chip ::v-deep .v-icon { color: var(--ql-accent) !important; }
.chip-key { color: var(--ql-muted); margin-right: 4px; }

/* ---------- Fields ---------- */
.dark-field ::v-deep .v-input__control .v-input__slot {
  background: var(--ql-field-bg) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset { border-color: var(--ql-border-strong) !important; }
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection,
.dark-field ::v-deep .v-file-input__text { color: var(--ql-text) !important; }
.dark-field ::v-deep .v-label { color: var(--ql-muted) !important; }
.dark-field.v-input--is-focused ::v-deep fieldset { border-color: var(--ql-accent) !important; }
.dark-field ::v-deep .v-icon { color: var(--ql-faint) !important; }
.dark-field.v-input--is-disabled { opacity: 0.55; }

::v-deep .v-menu__content .v-list { background: var(--ql-surface-solid) !important; }
::v-deep .v-menu__content .v-list-item__title { color: var(--ql-text-2) !important; }
::v-deep .v-menu__content .v-list-item--active { background: var(--ql-accent-soft) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: var(--ql-hover) !important; }
.menu-list { background: var(--ql-surface-solid) !important; border: 1px solid var(--ql-border); }

/* ---------- Table ---------- */
.dark-table { background: transparent !important; }
.dark-table ::v-deep table { background: transparent; table-layout: auto; }
.dark-table ::v-deep th {
  background: var(--ql-subtle) !important;
  color: var(--ql-muted) !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  border-bottom: 1px solid var(--ql-border) !important;
  white-space: nowrap;
}
.dark-table ::v-deep th .v-icon { color: var(--ql-muted) !important; }
.dark-table ::v-deep td {
  color: var(--ql-text-2) !important;
  border-bottom: 1px solid var(--ql-row-line) !important;
  font-size: 13.5px;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
  vertical-align: middle;
}
.dark-table ::v-deep td:first-child { color: var(--ql-faint) !important; font-weight: 600; }
.dark-table ::v-deep tbody tr { cursor: pointer; transition: background 0.15s ease; }
.dark-table ::v-deep tbody tr:hover { background: var(--ql-hover) !important; }
.dark-table ::v-deep tbody tr.row-selected { background: var(--ql-accent-soft) !important; }
.dark-table ::v-deep tbody tr.row-selected td:first-child { box-shadow: inset 3px 0 0 var(--ql-accent); }
.dark-table ::v-deep .v-data-footer {
  color: var(--ql-muted) !important;
  border-top: 1px solid var(--ql-border) !important;
}
.dark-table ::v-deep .v-data-footer__select .v-select__selection,
.dark-table ::v-deep .v-data-footer__icons-before .v-icon,
.dark-table ::v-deep .v-data-footer__icons-after .v-icon { color: var(--ql-muted) !important; }

.thumb {
  display: block;
  width: 64px;
  height: 52px;
  padding: 2px;
  border: 1px solid var(--ql-border-strong);
  border-radius: 8px;
  background: var(--ql-hover);
  overflow: hidden;
  cursor: zoom-in;
  transition: border-color 0.15s ease, transform 0.15s ease;
}
.thumb:hover { border-color: var(--ql-accent); transform: scale(1.04); }
.thumb:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }
.thumb img { display: block; width: 100%; height: 100%; object-fit: contain; border-radius: 6px; }

.question-cell { min-width: 220px; max-width: 560px; }
.question-text { line-height: 1.6; color: var(--ql-text); word-break: break-word; }
.answer-line { display: flex; align-items: center; gap: 5px; margin-top: 5px; font-size: 12px; color: var(--ql-muted); }
.answer-line span { white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }

.grade-subject { display: flex; flex-direction: column; line-height: 1.35; max-width: 180px; }
.grade-name { color: var(--ql-text); font-weight: 600; }
.subject-name { color: var(--ql-muted); font-size: 12px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; }
.medium-text { color: var(--ql-text-2); }

.difficulty { display: inline-flex; align-items: center; gap: 6px; }
.difficulty .dot { width: 8px; height: 8px; border-radius: 50%; background: var(--ql-faint); }
.diff-easy .dot { background: var(--ql-green); }
.diff-medium .dot { background: var(--ql-amber); }
.diff-hard .dot { background: var(--ql-red); }

.status-pill {
  display: inline-flex;
  align-items: center;
  padding: 3px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.st-green   { background: var(--ql-green-soft); color: var(--ql-green-text); }
.st-amber   { background: var(--ql-amber-soft); color: var(--ql-amber-text); }
.st-red     { background: var(--ql-red-soft); color: var(--ql-red); }
.st-neutral { background: var(--ql-neutral-soft); color: var(--ql-text-2); }

.row-actions { display: flex; justify-content: flex-end; align-items: center; gap: 2px; }

.empty-state { display: flex; flex-direction: column; align-items: center; padding: 44px 16px; text-align: center; }
.empty-title { color: var(--ql-text-2); font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: var(--ql-faint); font-size: 13.5px; margin-top: 4px; }

/* ---------- Drawer ---------- */
.detail-drawer {
  background: var(--ql-surface-solid) !important;
  border-left: 1px solid var(--ql-border);
  max-width: 100vw;
}
.drawer-inner { display: flex; flex-direction: column; height: 100%; }
.drawer-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 8px;
  padding: 14px 16px 14px 20px;
  border-bottom: 1px solid var(--ql-border);
}
.drawer-head-left { display: flex; align-items: center; }
.drawer-head-right { display: flex; align-items: center; gap: 2px; }
.drawer-id { color: var(--ql-faint); margin-left: 10px; font-size: 13px; }
.drawer-position { color: var(--ql-faint); font-size: 12px; margin-right: 6px; }
.drawer-body { flex: 1; overflow-y: auto; padding: 20px; }
.drawer-meta { color: var(--ql-muted); font-size: 12.5px; margin-bottom: 14px; }
.drawer-meta .sep { color: var(--ql-faint); margin: 0 4px; }
.drawer-question { color: var(--ql-text); font-size: 16px; line-height: 1.65; margin-bottom: 18px; }

.drawer-image {
  position: relative;
  display: block;
  width: 100%;
  margin-bottom: 18px;
  padding: 8px;
  background: var(--ql-subtle);
  border: 1px solid var(--ql-border);
  border-radius: 10px;
  cursor: zoom-in;
}
.drawer-image:hover { border-color: var(--ql-accent-border); }
.drawer-image:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }
.drawer-image-hint {
  position: absolute;
  right: 12px;
  bottom: 12px;
  display: inline-flex;
  align-items: center;
  gap: 4px;
  padding: 2px 8px;
  border-radius: 6px;
  background: rgba(15, 23, 42, 0.8);
  color: #FFFFFF;
  font-size: 11px;
}

.option-row {
  display: flex;
  align-items: center;
  gap: 12px;
  padding: 10px 12px;
  margin-bottom: 8px;
  border: 1px solid var(--ql-border);
  border-radius: 10px;
  color: var(--ql-text-2);
}
.option-row--correct { border-color: var(--ql-green-border); background: var(--ql-green-faint); }
.option-text { flex: 1; line-height: 1.5; }
.option-key {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 28px;
  height: 28px;
  flex: 0 0 28px;
  border-radius: 50%;
  background: var(--ql-neutral-soft);
  color: var(--ql-text-2);
  font-size: 12.5px;
  font-weight: 700;
}
.option-row--correct .option-key,
.option-key--correct { background: var(--ql-green); color: var(--ql-on-accent); }

.drawer-section { margin-top: 20px; }
.section-label { color: var(--ql-muted); font-size: 12.5px; font-weight: 600; margin-bottom: 4px; }
.section-text { color: var(--ql-text-2); font-size: 14px; line-height: 1.6; margin: 0; }
.reject-note { padding: 12px; border-radius: 10px; background: var(--ql-red-faint); }
.reject-note .section-label { color: var(--ql-red); }

.drawer-footer {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  gap: 8px;
  padding: 14px 20px;
  border-top: 1px solid var(--ql-border);
}

/* ---------- Image preview ---------- */
.image-dialog { position: relative; padding: 12px; background: #0B1120 !important; }
.image-dialog-img { display: block; width: 100%; max-height: 80vh; object-fit: contain; border-radius: 8px; }
.image-dialog-close {
  position: absolute;
  top: 10px;
  right: 10px;
  z-index: 2;
  background: rgba(15, 23, 42, 0.85) !important;
  color: #FFFFFF !important;
}

/* ---------- Dialogs ---------- */
.dialog-card { background: var(--ql-surface-solid) !important; border: 1px solid var(--ql-border); border-radius: 14px; }
.dialog-title {
  color: var(--ql-text);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  padding: 20px 24px 8px !important;
}
.dialog-sub { color: var(--ql-muted); font-family: 'Roboto', sans-serif; font-weight: 400; font-size: 13.5px; margin-top: 4px; }
.dialog-body { padding: 8px 24px !important; color: var(--ql-text-2); }
.edit-body { max-height: 68vh; }
.dialog-actions { border-top: 1px solid var(--ql-row-line); padding: 12px 24px !important; }

.quote {
  padding: 12px 14px;
  border-left: 3px solid var(--ql-border-strong);
  background: var(--ql-subtle);
  border-radius: 0 8px 8px 0;
  color: var(--ql-text);
  font-size: 14px;
  line-height: 1.55;
}

.form-section { padding: 14px 0 6px; border-bottom: 1px solid var(--ql-row-line); margin-bottom: 8px; }
.form-section:last-child { border-bottom: 0; }
.section-title { color: var(--ql-text); font-size: 15px; font-weight: 600; margin: 0; }
.section-hint { color: var(--ql-muted); font-size: 13px; margin: 2px 0 14px; }
.optional { color: var(--ql-faint); font-size: 11.5px; font-weight: 500; margin-left: 6px; }

.edit-image-box {
  padding: 14px;
  border: 1px dashed var(--ql-border-strong);
  border-radius: 12px;
  background: var(--ql-subtle);
}
.edit-image-preview { margin-bottom: 14px; }
.edit-image-caption { color: var(--ql-muted); font-size: 12px; margin-bottom: 6px; }

.edit-option {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 10px;
  padding: 6px 8px;
  border: 1px solid transparent;
  border-radius: 10px;
}
.edit-option--correct { border-color: var(--ql-green-border); background: var(--ql-green-faint); }
.edit-option .dark-field { flex: 1; }
.option-key--button { border: 0; cursor: pointer; font-family: inherit; }
.option-key--button:hover { background: var(--ql-green-soft); }
.option-key--button:focus-visible { outline: 2px solid var(--ql-accent); outline-offset: 2px; }
.correct-tag { color: var(--ql-green-text); font-size: 12px; font-weight: 700; white-space: nowrap; }
.hint-text { color: var(--ql-muted); font-size: 12.5px; margin: 6px 0 0; }

/* ---------- Responsive ---------- */
@media (max-width: 960px) {
  .filter-search { max-width: none; flex-basis: 100%; }
  .result-count { display: none; }
  .filter-row--cascade .v-icon { display: none; }
}
</style>
