<template>
  <div>
    <!-- ============ PAGE HEADER ============ -->
    <div class="page-head mb-6">
      <div>
        <h1 class="page-title">
          Government exam subjects
        </h1>
        <p class="page-subtitle">
          Add the subjects that make up each government exam. Questions are then added under these subjects.
        </p>
      </div>

      <v-btn class="create-btn" large @click="openCreateDialog">
        <v-icon left size="18">
          mdi-plus
        </v-icon>
        Add subject
      </v-btn>
    </div>

    <!-- ============ SUMMARY ============ -->
    <v-row dense class="mb-4">
      <v-col v-for="stat in stats" :key="stat.label" cols="12" sm="4">
        <div class="stat-card">
          <span class="stat-icon" :class="stat.cls">
            <v-icon size="20">{{ stat.icon }}</v-icon>
          </span>
          <div>
            <div class="stat-value">
              {{ stat.value }}
            </div>
            <div class="stat-label">
              {{ stat.label }}
            </div>
          </div>
        </div>
      </v-col>
    </v-row>

    <v-card class="panel-card" flat>
      <!-- ============ TOOLBAR ============ -->
      <div class="toolbar">
        <div class="toolbar-title">
          Subjects
        </div>

        <div class="toolbar-right">
          <v-select
            v-model="filterExamId"
            :items="exams"
            item-text="name"
            item-value="id"
            placeholder="All government exams"
            prepend-inner-icon="mdi-book-open-page-variant-outline"
            outlined
            dense
            clearable
            hide-details
            class="dark-field exam-field"
            @change="loadSubjects"
          />

          <v-text-field
            v-model="search"
            placeholder="Search subjects, then press Enter"
            prepend-inner-icon="mdi-magnify"
            outlined
            dense
            clearable
            hide-details
            class="dark-field search-field"
            @keyup.enter="loadSubjects"
            @click:clear="onSearchCleared"
          />

          <v-btn
            outlined
            class="search-btn"
            :loading="loading"
            @click="loadSubjects"
          >
            Search
          </v-btn>
        </div>
      </div>

      <!-- ============ TABLE ============ -->
      <v-data-table
        :headers="headers"
        :items="subjects"
        :loading="loading"
        :items-per-page="15"
        :footer-props="{ itemsPerPageOptions: [15, 30, 50], itemsPerPageText: 'Subjects per page' }"
        loading-text="Loading subjects…"
        class="dark-table"
      >
        <!-- Subject: image + name + languages -->
        <template #item.name="{ item }">
          <div class="subject-cell">
            <span class="subject-tile">
              <v-img
                v-if="item.icon"
                :src="item.icon"
                width="40"
                height="40"
                contain
                class="rounded"
              />
              <v-icon v-else size="22" color="#22D3EE">
                mdi-book-open-page-variant
              </v-icon>
            </span>

            <div>
              <div class="cell-name">
                {{ item.name }}
              </div>

              <div class="lang-group">
                <v-tooltip
                  v-for="loc in languages"
                  :key="loc.code"
                  top
                >
                  <template #activator="{ on, attrs }">
                    <span
                      class="lang-badge"
                      :class="{ done: hasTranslation(item, loc.code) }"
                      v-bind="attrs"
                      v-on="on"
                    >
                      {{ loc.code.toUpperCase() }}
                    </span>
                  </template>
                  <span>
                    {{ loc.name }}: {{ hasTranslation(item, loc.code) ? 'added' : 'missing' }}
                  </span>
                </v-tooltip>
              </div>
            </div>
          </div>
        </template>

        <template #item.exam="{ item }">
          <div class="cell-name">
            {{ item.exam ? item.exam.name : 'Unknown exam' }}
          </div>
          <div v-if="item.exam && item.exam.category" class="cell-sub">
            {{ item.exam.category.name }}
          </div>
        </template>

        <template #item.questions_count="{ item }">
          <span class="q-chip" :class="{ zero: !item.questions_count }">
            <v-icon size="14">mdi-help-circle-outline</v-icon>
            {{ item.questions_count || 0 }}
            {{ (item.questions_count || 0) === 1 ? 'question' : 'questions' }}
          </span>
        </template>

        <template #item.sort_order="{ item }">
          <span class="order-badge">{{ item.sort_order }}</span>
        </template>

        <template #item.is_active="{ item }">
          <span class="status-pill" :class="item.is_active ? 'is-on' : 'is-off'">
            <span class="status-dot" />
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </span>
        </template>

        <template #item.actions="{ item }">
          <div class="actions-cell">
            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn edit"
                  aria-label="Edit subject"
                  v-bind="attrs"
                  v-on="on"
                  @click="editSubject(item)"
                >
                  <v-icon size="18">
                    mdi-pencil-outline
                  </v-icon>
                </v-btn>
              </template>
              <span>Edit</span>
            </v-tooltip>

            <v-tooltip top>
              <template #activator="{ on, attrs }">
                <v-btn
                  icon
                  small
                  class="icon-btn delete"
                  aria-label="Delete subject"
                  v-bind="attrs"
                  v-on="on"
                  @click="askDelete(item)"
                >
                  <v-icon size="18">
                    mdi-trash-can-outline
                  </v-icon>
                </v-btn>
              </template>
              <span>Delete</span>
            </v-tooltip>
          </div>
        </template>

        <template #no-data>
          <div class="empty-state">
            <v-icon size="44" color="#475569">
              mdi-book-open-page-variant-outline
            </v-icon>
            <div class="empty-title">
              {{ filterExamId || search ? 'No subjects match your filters' : 'No subjects yet' }}
            </div>
            <div class="empty-text">
              {{ filterExamId || search ? 'Try a different exam or search term.' : 'Add the first subject for a government exam.' }}
            </div>
            <v-btn
              v-if="filterExamId || search"
              small
              text
              class="cancel-btn mt-2"
              @click="clearFilters"
            >
              Clear filters
            </v-btn>
            <v-btn v-else class="create-btn mt-4" @click="openCreateDialog">
              <v-icon left size="18">
                mdi-plus
              </v-icon>
              Add subject
            </v-btn>
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- ============ CREATE / EDIT DIALOG ============ -->
    <v-dialog v-model="dialog" max-width="720" persistent scrollable>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          <div>
            {{ isEdit ? 'Edit subject' : 'Add subject' }}
            <div class="dialog-sub">
              {{ isEdit ? 'Update the details below and save your changes.' : 'Fill in the details below to add a subject to an exam.' }}
            </div>
          </div>
          <v-spacer />
          <v-btn icon small aria-label="Close" :disabled="saving" @click="closeDialog">
            <v-icon>mdi-close</v-icon>
          </v-btn>
        </v-card-title>

        <v-card-text class="dialog-body">
          <v-form ref="subjectForm">
            <!-- 1. Exam -->
            <section class="form-section">
              <h3 class="section-title">
                Which exam is this for?
              </h3>

              <v-select
                v-model="form.government_exam_id"
                :items="exams"
                item-text="name"
                item-value="id"
                label="Government exam"
                outlined
                dense
                class="dark-field mt-3"
                :rules="[v => !!v || 'Please select a Government Exam']"
              />
            </section>

            <!-- 2. Names -->
            <section class="form-section">
              <h3 class="section-title">
                Subject name and description
              </h3>
              <p class="section-hint">
                English is required. Add Sinhala and Tamil so every student sees the subject in their language.
              </p>

              <v-tabs
                v-model="languageTab"
                background-color="transparent"
                color="#22D3EE"
                grow
                class="lang-tabs mb-4"
              >
                <v-tab class="lang-tab">
                  English
                  <span class="req">Required</span>
                </v-tab>
                <v-tab class="lang-tab">
                  සිංහල
                  <v-icon v-if="form.translations.si.name" size="14" color="#34D399" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
                <v-tab class="lang-tab">
                  தமிழ்
                  <v-icon v-if="form.translations.ta.name" size="14" color="#34D399" class="ml-1">
                    mdi-check-circle
                  </v-icon>
                </v-tab>
              </v-tabs>

              <v-tabs-items v-model="languageTab" class="transparent-items">
                <!-- English -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.en.name"
                    label="Subject name (English)"
                    outlined
                    dense
                    class="dark-field mt-1"
                    :rules="[v => !!(v && v.trim()) || 'English subject name is required']"
                  />

                  <v-textarea
                    v-model="form.translations.en.description"
                    label="Description (English)"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.si.name"
                    label="විෂය නාමය (සිංහල)"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.si.description"
                    label="විස්තරය (සිංහල)"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item>
                  <v-text-field
                    v-model="form.translations.ta.name"
                    label="பாடத்தின் பெயர் (தமிழ்)"
                    outlined
                    dense
                    class="dark-field mt-1"
                  />

                  <v-textarea
                    v-model="form.translations.ta.description"
                    label="விளக்கம் (தமிழ்)"
                    outlined
                    dense
                    rows="3"
                    class="dark-field"
                  />
                </v-tab-item>
              </v-tabs-items>
            </section>

            <!-- 3. Image, order, visibility -->
            <section class="form-section">
              <h3 class="section-title">
                Image, order and visibility
              </h3>

              <div v-if="form.icon_preview || form.existing_icon" class="image-preview mt-3">
                <v-img
                  :src="form.icon_preview || form.existing_icon"
                  width="72"
                  height="72"
                  contain
                />
                <span>{{ form.icon_preview ? 'New image' : 'Current image' }}</span>
              </div>

              <v-file-input
                v-model="form.icon_file"
                label="Upload subject image (PNG, JPG or WebP)"
                accept="image/png,image/jpeg,image/webp"
                prepend-icon=""
                prepend-inner-icon="mdi-image-outline"
                outlined
                dense
                show-size
                clearable
                class="dark-field mt-3"
                @change="onSubjectImageSelected"
              />

              <v-text-field
                v-model.number="form.sort_order"
                label="Display order (0 shows first)"
                type="number"
                min="0"
                outlined
                dense
                class="dark-field"
              />

              <div class="active-row">
                <div>
                  <div class="active-title">
                    Active
                  </div>
                  <div class="muted">
                    Inactive subjects are hidden from students.
                  </div>
                </div>
                <v-switch
                  v-model="form.is_active"
                  color="success"
                  inset
                  hide-details
                  class="mt-0 pt-0"
                  :aria-label="form.is_active ? 'Active' : 'Inactive'"
                />
              </div>
            </section>
          </v-form>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn text class="cancel-btn" :disabled="saving" @click="closeDialog">
            Cancel
          </v-btn>

          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving"
            @click="saveSubject"
          >
            {{ isEdit ? 'Save changes' : 'Create subject' }}
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>

    <!-- ============ DELETE CONFIRM ============ -->
    <v-dialog v-model="deleteDialog" max-width="420" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          Delete this subject?
        </v-card-title>
        <v-card-text class="delete-text">
          <strong>{{ selectedSubject ? selectedSubject.name : '' }}</strong>
          will be removed. This can’t be undone.
        </v-card-text>
        <v-card-actions class="dialog-actions">
          <v-spacer />
          <v-btn text class="cancel-btn" :disabled="deleting" @click="deleteDialog = false">
            Keep subject
          </v-btn>
          <v-btn
            class="danger-btn"
            :loading="deleting"
            :disabled="deleting"
            @click="confirmDelete"
          >
            Delete subject
          </v-btn>
        </v-card-actions>
      </v-card>
    </v-dialog>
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
      dialog: false,
      deleteDialog: false,
      selectedSubject: null,
      isEdit: false,

      languageTab: 0,

      languages: [
        { code: 'en', name: 'English' },
        { code: 'si', name: 'Sinhala' },
        { code: 'ta', name: 'Tamil' }
      ],

      subjects: [],
      exams: [],

      filterExamId: null,
      search: '',

      form: {
        id: null,
        government_exam_id: null,

        translations: {
          en: {
            name: '',
            description: ''
          },
          si: {
            name: '',
            description: ''
          },
          ta: {
            name: '',
            description: ''
          }
        },

        sort_order: 0,
        is_active: true,
        icon_file: null,
        existing_icon: null,
        icon_preview: null
      },

      headers: [
        { text: 'Subject', value: 'name' },
        { text: 'Government exam', value: 'exam', sortable: false },
        { text: 'Questions', value: 'questions_count' },
        { text: 'Order', value: 'sort_order' },
        { text: 'Status', value: 'is_active' },
        { text: 'Actions', value: 'actions', sortable: false, align: 'end' }
      ]
    }
  },

  computed: {
    stats () {
      const total = this.subjects.length
      const active = this.subjects.filter(s => s.is_active).length
      const questions = this.subjects.reduce(
        (sum, s) => sum + (Number(s.questions_count) || 0),
        0
      )
      return [
        { label: 'Subjects', value: total, icon: 'mdi-book-multiple-outline', cls: 'blue' },
        { label: 'Active', value: active, icon: 'mdi-check-circle-outline', cls: 'green' },
        { label: 'Questions in these subjects', value: questions, icon: 'mdi-help-circle-outline', cls: 'violet' }
      ]
    }
  },

  mounted () {
    this.loadExams()
    this.loadSubjects()
  },

  beforeDestroy () {
    if (this.form.icon_preview) {
      URL.revokeObjectURL(this.form.icon_preview)
    }
  },

  methods: {
    notify (type, message) {
      if (this.$toast && typeof this.$toast[type] === 'function') {
        this.$toast[type](message)
      } else {
        console.log(message)
      }
    },

    hasTranslation (subject, locale) {
      const translation = (subject.translations || []).find(
        item => item.locale === locale
      )

      if (!translation) {
        return false
      }

      return Boolean(
        translation.name && translation.name.trim()
      )
    },

    onSearchCleared () {
      this.$nextTick(() => {
        this.search = ''
        this.loadSubjects()
      })
    },

    clearFilters () {
      this.filterExamId = null
      this.search = ''
      this.loadSubjects()
    },

    async loadExams () {
      try {
        const response = await this.$axios.get(
          '/admin/government-exams'
        )

        const result = response.data.data

        this.exams = Array.isArray(result)
          ? result
          : (result && result.data) || []
      } catch (error) {
        console.error('Failed to load Government Exams:', error)
        this.notify('error', 'Failed to load Government Exams')
      }
    },

    async loadSubjects () {
      try {
        this.loading = true

        const params = {}

        if (this.filterExamId) {
          params.government_exam_id = this.filterExamId
        }

        if (this.search) {
          params.search = this.search
        }

        const response = await this.$axios.get(
          '/admin/government-exam-subjects',
          { params }
        )

        const result = response.data.data

        this.subjects = Array.isArray(result)
          ? result
          : (result && result.data) || []
      } catch (error) {
        console.error('Failed to load subjects:', error)
        this.notify('error', 'Failed to load Government Exam Subjects')
      } finally {
        this.loading = false
      }
    },

    onSubjectImageSelected (file) {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
        this.form.icon_preview = null
      }

      if (!file) {
        this.form.icon_file = null
        return
      }

      this.form.icon_file = file
      this.form.icon_preview = URL.createObjectURL(file)
    },

    resetForm () {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
      }

      this.languageTab = 0

      this.form = {
        id: null,
        government_exam_id: this.filterExamId || null,

        translations: {
          en: {
            name: '',
            description: ''
          },
          si: {
            name: '',
            description: ''
          },
          ta: {
            name: '',
            description: ''
          }
        },

        sort_order: 0,
        is_active: true,
        icon_file: null,
        existing_icon: null,
        icon_preview: null
      }

      if (this.$refs.subjectForm) {
        this.$refs.subjectForm.resetValidation()
      }
    },

    openCreateDialog () {
      this.isEdit = false
      this.resetForm()
      this.dialog = true
    },

    editSubject (subject) {
      this.isEdit = true
      this.languageTab = 0

      const translations = {
        en: {
          name: subject.name || '',
          description: subject.description || ''
        },
        si: {
          name: '',
          description: ''
        },
        ta: {
          name: '',
          description: ''
        }
      }

      ;(subject.translations || []).forEach((translation) => {
        const locale = translation.locale

        if (translations[locale]) {
          translations[locale] = {
            name: translation.name || '',
            description: translation.description || ''
          }
        }
      })

      this.form = {
        id: subject.id,
        government_exam_id: subject.government_exam_id,

        translations,

        sort_order: subject.sort_order || 0,
        is_active: Boolean(subject.is_active),
        icon_file: null,
        existing_icon: subject.icon || null,
        icon_preview: null
      }

      this.dialog = true

      this.$nextTick(() => {
        if (this.$refs.subjectForm) {
          this.$refs.subjectForm.resetValidation()
        }
      })
    },

    closeDialog () {
      if (this.form.icon_preview) {
        URL.revokeObjectURL(this.form.icon_preview)
      }

      this.dialog = false
      this.resetForm()
    },

    async saveSubject () {
      if (!this.$refs.subjectForm.validate()) {
        // The required English name is on the first tab: show it.
        const enName = this.form.translations.en.name
        if (!enName || !enName.trim()) {
          this.languageTab = 0
        }
        return
      }

      try {
        this.saving = true

        const formData = new FormData()

        formData.append(
          'government_exam_id',
          this.form.government_exam_id
        )

        // English fallback fields
        formData.append(
          'name',
          this.form.translations.en.name.trim()
        )

        formData.append(
          'description',
          this.form.translations.en.description || ''
        )

        // English translation
        formData.append(
          'translations[en][name]',
          this.form.translations.en.name.trim()
        )

        formData.append(
          'translations[en][description]',
          this.form.translations.en.description || ''
        )

        // Sinhala translation
        formData.append(
          'translations[si][name]',
          this.form.translations.si.name.trim()
        )

        formData.append(
          'translations[si][description]',
          this.form.translations.si.description || ''
        )

        // Tamil translation
        formData.append(
          'translations[ta][name]',
          this.form.translations.ta.name.trim()
        )

        formData.append(
          'translations[ta][description]',
          this.form.translations.ta.description || ''
        )

        formData.append(
          'sort_order',
          Number(this.form.sort_order) || 0
        )

        formData.append(
          'is_active',
          this.form.is_active ? '1' : '0'
        )

        if (this.form.icon_file) {
          formData.append('icon', this.form.icon_file)
        }

        let response

        if (this.isEdit) {
          formData.append('_method', 'PUT')

          response = await this.$axios.post(
            `/admin/government-exam-subjects/${this.form.id}`,
            formData
          )
        } else {
          response = await this.$axios.post(
            '/admin/government-exam-subjects',
            formData
          )
        }

        this.notify(
          'success',
          response.data.message || 'Subject saved successfully'
        )

        this.closeDialog()

        await this.loadSubjects()
      } catch (error) {
        console.error(
          'Failed to save subject:',
          error.response || error
        )

        const data = error.response && error.response.data

        let message = (data && data.message) || 'Failed to save subject'

        if (data && data.errors) {
          const firstField = Object.keys(data.errors)[0]

          if (firstField && data.errors[firstField].length) {
            message = data.errors[firstField][0]
          }
        }

        this.notify('error', message)
      } finally {
        this.saving = false
      }
    },

    askDelete (subject) {
      this.selectedSubject = subject
      this.deleteDialog = true
    },

    async confirmDelete () {
      const subject = this.selectedSubject

      if (!subject) {
        return
      }

      try {
        this.deleting = true

        const response = await this.$axios.delete(
          `/admin/government-exam-subjects/${subject.id}`
        )

        this.notify(
          'success',
          response.data.message || 'Subject deleted successfully'
        )

        this.deleteDialog = false
        this.selectedSubject = null

        await this.loadSubjects()
      } catch (error) {
        console.error('Failed to delete subject:', error.response || error)

        const message =
          (error.response &&
            error.response.data &&
            error.response.data.message) ||
          'Failed to delete subject'

        this.notify('error', message)
      } finally {
        this.deleting = false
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
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 26px;
  margin: 0;
}
.page-subtitle {
  color: #94A3B8;
  font-size: 14px;
  line-height: 1.5;
  max-width: 600px;
  margin: 6px 0 0;
}
.muted { color: #64748B; font-size: 13px; }

/* ---------- Buttons ---------- */
.create-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
  box-shadow: none !important;
}
.save-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.cancel-btn { color: #94A3B8 !important; text-transform: none; letter-spacing: 0; }
.search-btn {
  height: 40px !important;
  color: #22D3EE !important;
  border-color: rgba(34, 211, 238, 0.4) !important;
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
}
.danger-btn {
  background: #EF4444 !important;
  color: #fff !important;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: none;
}
.icon-btn.edit   { color: #FBBF24 !important; }
.icon-btn.delete { color: #F87171 !important; }
.icon-btn:hover  { background: rgba(255, 255, 255, 0.06); }
.icon-btn:focus-visible { outline: 2px solid #22D3EE; outline-offset: 2px; }

/* ---------- Stats ---------- */
.stat-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 14px 18px;
  background: rgba(17, 25, 45, 0.72);
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 12px;
}
.stat-icon {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 40px;
  height: 40px;
  border-radius: 10px;
}
.stat-icon.blue   { background: rgba(59, 130, 246, 0.14); color: #60A5FA; }
.stat-icon.green  { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.stat-icon.violet { background: rgba(167, 139, 250, 0.16); color: #A78BFA; }
.stat-icon .v-icon { color: inherit !important; }
.stat-value {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-size: 22px;
  font-weight: 700;
  line-height: 1.1;
}
.stat-label { color: #94A3B8; font-size: 12.5px; margin-top: 2px; }

/* ---------- Panel / toolbar ---------- */
.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
  overflow: hidden;
}
.toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  gap: 12px;
  padding: 14px 16px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.12);
}
.toolbar-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 15px;
}
.toolbar-right {
  display: flex;
  gap: 10px;
  flex: 1 1 560px;
  justify-content: flex-end;
  flex-wrap: wrap;
}
.exam-field { flex: 0 1 250px; min-width: 200px; }
.search-field { flex: 0 1 280px; min-width: 200px; }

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

::v-deep .v-menu__content .v-list { background: #0F1729 !important; }
::v-deep .v-menu__content .v-list-item__title { color: #E2E8F0 !important; }
::v-deep .v-menu__content .v-list-item--active { background: rgba(34, 211, 238, 0.12) !important; }
::v-deep .v-menu__content .v-list-item:hover { background: rgba(255, 255, 255, 0.05) !important; }

/* ---------- Table ---------- */
.dark-table { background: transparent !important; }
.dark-table ::v-deep table { background: transparent; }
.dark-table ::v-deep th {
  background: rgba(148, 163, 184, 0.05) !important;
  color: #94A3B8 !important;
  font-size: 12.5px !important;
  font-weight: 600 !important;
  height: 46px !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
}
.dark-table ::v-deep td {
  color: #E2E8F0 !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08) !important;
  font-size: 14px;
  padding-top: 12px !important;
  padding-bottom: 12px !important;
}
.dark-table ::v-deep tbody tr:hover { background: rgba(255, 255, 255, 0.03) !important; }
.dark-table ::v-deep .v-data-footer {
  color: #94A3B8 !important;
  border-top: 1px solid rgba(148, 163, 184, 0.12) !important;
}
.dark-table ::v-deep .v-data-footer .v-icon,
.dark-table ::v-deep .v-select__selection { color: #94A3B8 !important; }

.subject-cell { display: flex; align-items: center; gap: 14px; min-width: 240px; }
.subject-tile {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 50px;
  height: 50px;
  border-radius: 12px;
  background: rgba(255, 255, 255, 0.04);
  border: 1px solid rgba(148, 163, 184, 0.2);
}
.cell-name { color: #F1F5F9; font-weight: 600; font-size: 14.5px; line-height: 1.3; }
.cell-sub { color: #64748B; font-size: 12px; margin-top: 2px; }

.lang-group { display: flex; gap: 4px; margin-top: 6px; }
.lang-badge {
  padding: 1px 7px;
  border-radius: 6px;
  border: 1px dashed rgba(148, 163, 184, 0.35);
  color: #64748B;
  font-size: 10.5px;
  font-weight: 700;
  cursor: default;
}
.lang-badge.done {
  border: 1px solid rgba(52, 211, 153, 0.4);
  background: rgba(52, 211, 153, 0.12);
  color: #34D399;
}

.q-chip {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 4px 12px;
  border-radius: 999px;
  background: rgba(99, 102, 241, 0.16);
  color: #A5B4FC;
  font-size: 12.5px;
  font-weight: 600;
  white-space: nowrap;
}
.q-chip .v-icon { color: inherit !important; }
.q-chip.zero { background: rgba(148, 163, 184, 0.12); color: #94A3B8; }

.order-badge {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  min-width: 28px;
  height: 28px;
  padding: 0 8px;
  border-radius: 8px;
  background: rgba(148, 163, 184, 0.12);
  color: #CBD5E1;
  font-weight: 600;
  font-size: 13px;
}

.status-pill {
  display: inline-flex;
  align-items: center;
  gap: 7px;
  padding: 4px 12px;
  border-radius: 999px;
  font-size: 12.5px;
  font-weight: 600;
}
.status-dot { width: 7px; height: 7px; border-radius: 50%; background: currentColor; }
.status-pill.is-on  { background: rgba(52, 211, 153, 0.14); color: #34D399; }
.status-pill.is-off { background: rgba(248, 113, 113, 0.14); color: #F87171; }

.actions-cell { display: inline-flex; gap: 2px; }

.empty-state {
  display: flex;
  flex-direction: column;
  align-items: center;
  padding: 44px 16px;
  text-align: center;
}
.empty-title { color: #E2E8F0; font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: #64748B; font-size: 13.5px; margin-top: 4px; }

/* ---------- Dialogs ---------- */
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
.dialog-body { padding: 8px 24px !important; max-height: 68vh; }
.dialog-actions {
  border-top: 1px solid rgba(148, 163, 184, 0.1);
  padding: 12px 24px !important;
}

.form-section {
  padding: 14px 0 6px;
  border-bottom: 1px solid rgba(148, 163, 184, 0.1);
  margin-bottom: 8px;
}
.form-section:last-child { border-bottom: 0; }
.section-title { color: #F1F5F9; font-size: 15px; font-weight: 600; margin: 0; }
.section-hint { color: #94A3B8; font-size: 13px; margin: 2px 0 14px; }

.lang-tabs ::v-deep .v-tabs-bar { background: transparent !important; }
.lang-tab {
  text-transform: none;
  letter-spacing: 0;
  font-weight: 600;
  color: #94A3B8 !important;
}
.lang-tab.v-tab--active { color: #22D3EE !important; }
.req {
  margin-left: 8px;
  padding: 1px 7px;
  border-radius: 6px;
  background: rgba(245, 158, 11, 0.16);
  color: #FBBF24;
  font-size: 10.5px;
}
.transparent-items { background: transparent !important; }

.image-preview {
  display: flex;
  align-items: center;
  gap: 12px;
  color: #94A3B8;
  font-size: 13px;
}
.image-preview .v-image {
  flex: 0 0 72px;
  border-radius: 10px;
  background: rgba(255, 255, 255, 0.04);
}

.active-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 16px;
  padding: 12px 14px;
  margin-bottom: 8px;
  border: 1px solid rgba(148, 163, 184, 0.16);
  border-radius: 10px;
}
.active-title { color: #E2E8F0; font-weight: 600; font-size: 14px; }
.delete-text { color: #CBD5E1 !important; font-size: 14.5px; }
.delete-text strong { color: #F1F5F9; }
</style>
