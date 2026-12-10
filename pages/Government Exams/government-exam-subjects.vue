<template>
  <div>
    <div class="mb-6">
      <h1 class="page-title">
        Government Exam Subjects
      </h1>
      <p class="page-subtitle">
        Manage subjects under Government Recruitment and Competitive Exams.
      </p>
    </div>

    <v-card class="panel-card" flat>
      <v-card-title class="panel-title d-flex align-center">
        Subjects List

        <v-spacer />

        <v-btn class="create-btn" @click="openCreateDialog">
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Add Subject
        </v-btn>
      </v-card-title>

      <v-card-text>
        <v-row>
          <v-col cols="12" md="5">
            <v-select
              v-model="filterExamId"
              :items="exams"
              item-text="name"
              item-value="id"
              label="Filter by Government Exam"
              outlined
              dense
              clearable
              class="dark-field"
              @change="loadSubjects"
            />
          </v-col>

          <v-col cols="12" md="4">
            <v-text-field
              v-model="search"
              label="Search subjects"
              outlined
              dense
              clearable
              class="dark-field"
              @keyup.enter="loadSubjects"
            />
          </v-col>

          <v-col cols="12" md="3">
            <v-btn
              block
              outlined
              class="mt-1"
              :loading="loading"
              @click="loadSubjects"
            >
              <v-icon left>
                mdi-magnify
              </v-icon>
              Search
            </v-btn>
          </v-col>
        </v-row>
      </v-card-text>

      <v-data-table
        :headers="headers"
        :items="subjects"
        :loading="loading"
        class="dark-table"
        :items-per-page="15"
      >
        <template #item.icon="{ item }">
          <v-img
            v-if="item.icon"
            :src="item.icon"
            width="48"
            height="48"
            contain
            class="rounded"
          />

          <v-icon v-else size="32" color="grey">
            mdi-book-open-page-variant
          </v-icon>
        </template>

        <template #item.name="{ item }">
          <div class="font-weight-medium">
            {{ item.name }}
          </div>

          <div class="mt-1">
            <v-chip
              v-for="lang in ['en', 'si', 'ta']"
              :key="lang"
              x-small
              class="mr-1"
              :color="hasTranslation(item, lang) ? 'success' : 'grey'"
              text-color="white"
            >
              {{ lang.toUpperCase() }}
            </v-chip>
          </div>
        </template>

        <template #item.exam="{ item }">
          <div>
            <div class="font-weight-medium">
              {{ item.exam ? item.exam.name : 'Unknown Exam' }}
            </div>
            <small class="grey--text">
              {{ item.exam && item.exam.category
                ? item.exam.category.name
                : '' }}
            </small>
          </div>
        </template>

        <template #item.questions_count="{ item }">
          <v-chip small color="primary" outlined>
            {{ item.questions_count || 0 }} Questions
          </v-chip>
        </template>

        <template #item.is_active="{ item }">
          <v-chip
            small
            :class="item.is_active ? 'chip-green' : 'chip-red'"
          >
            {{ item.is_active ? 'Active' : 'Inactive' }}
          </v-chip>
        </template>

        <template #item.actions="{ item }">
          <v-btn
            x-small
            class="edit-btn mr-2"
            @click="editSubject(item)"
          >
            Edit
          </v-btn>

          <v-btn
            x-small
            class="delete-btn"
            @click="deleteSubject(item)"
          >
            Delete
          </v-btn>
        </template>

        <template #no-data>
          <div class="text-center pa-8 empty-text">
            No Government Exam Subjects found.
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- Create / Edit Dialog -->
    <v-dialog v-model="dialog" max-width="680" persistent>
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          {{ isEdit ? 'Edit Government Exam Subject' : 'Add Government Exam Subject' }}
        </v-card-title>

        <v-card-text>
          <v-form ref="subjectForm">
            <v-select
              v-model="form.government_exam_id"
              :items="exams"
              item-text="name"
              item-value="id"
              label="Government Exam"
              outlined
              class="dark-field mt-4"
              :rules="[v => !!v || 'Please select a Government Exam']"
            />

            <!-- Multilingual Subject Details -->
            <div class="mb-4">
              <v-tabs
                v-model="languageTab"
                background-color="transparent"
                grow
                show-arrows
              >
                <v-tab>English</v-tab>
                <v-tab>සිංහල</v-tab>
                <v-tab>தமிழ்</v-tab>
              </v-tabs>

              <v-tabs-items v-model="languageTab">
                <!-- English -->
                <v-tab-item>
                  <v-card flat color="transparent">
                    <v-card-text class="px-0">
                      <v-text-field
                        v-model="form.translations.en.name"
                        label="Subject Name (English)"
                        outlined
                        dense
                        class="dark-field"
                        :rules="[v => !!(v && v.trim()) || 'English subject name is required']"
                      />

                      <v-textarea
                        v-model="form.translations.en.description"
                        label="Description (English)"
                        outlined
                        rows="3"
                        class="dark-field"
                      />
                    </v-card-text>
                  </v-card>
                </v-tab-item>

                <!-- Sinhala -->
                <v-tab-item>
                  <v-card flat color="transparent">
                    <v-card-text class="px-0">
                      <v-text-field
                        v-model="form.translations.si.name"
                        label="විෂය නාමය (සිංහල)"
                        outlined
                        dense
                        class="dark-field"
                      />

                      <v-textarea
                        v-model="form.translations.si.description"
                        label="විස්තරය (සිංහල)"
                        outlined
                        rows="3"
                        class="dark-field"
                      />
                    </v-card-text>
                  </v-card>
                </v-tab-item>

                <!-- Tamil -->
                <v-tab-item>
                  <v-card flat color="transparent">
                    <v-card-text class="px-0">
                      <v-text-field
                        v-model="form.translations.ta.name"
                        label="பாடத்தின் பெயர் (தமிழ்)"
                        outlined
                        dense
                        class="dark-field"
                      />

                      <v-textarea
                        v-model="form.translations.ta.description"
                        label="விளக்கம் (தமிழ்)"
                        outlined
                        rows="3"
                        class="dark-field"
                      />
                    </v-card-text>
                  </v-card>
                </v-tab-item>
              </v-tabs-items>
            </div>

            <!-- Subject Image -->
            <div class="mb-4">
              <div class="text-subtitle-2 mb-2">
                Subject Image
              </div>

              <v-img
                v-if="form.icon_preview || form.existing_icon"
                :src="form.icon_preview || form.existing_icon"
                max-width="180"
                max-height="140"
                contain
                class="mb-3 rounded"
              />

              <v-file-input
                v-model="form.icon_file"
                label="Upload Subject Image"
                accept="image/png,image/jpeg,image/webp"
                prepend-icon="mdi-image"
                outlined
                dense
                show-size
                clearable
                class="dark-field"
                @change="onSubjectImageSelected"
              />
            </div>

            <v-text-field
              v-model.number="form.sort_order"
              label="Sort Order"
              type="number"
              min="0"
              outlined
              class="dark-field"
            />

            <v-switch
              v-model="form.is_active"
              label="Active"
              color="success"
            />
          </v-form>
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn
            text
            class="cancel-btn"
            :disabled="saving"
            @click="closeDialog"
          >
            Cancel
          </v-btn>

          <v-btn
            class="save-btn"
            :loading="saving"
            :disabled="saving"
            @click="saveSubject"
          >
            {{ isEdit ? 'Update Subject' : 'Save Subject' }}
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
      dialog: false,
      isEdit: false,

      languageTab: 0,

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
        { text: 'Image', value: 'icon', sortable: false, width: 90 },
        { text: 'ID', value: 'id', width: 70 },
        { text: 'Subject Name', value: 'name' },
        { text: 'Government Exam', value: 'exam' },
        { text: 'Questions', value: 'questions_count' },
        { text: 'Sort Order', value: 'sort_order' },
        { text: 'Status', value: 'is_active' },
        { text: 'Actions', value: 'actions', sortable: false }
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
        this.languageTab = 0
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

    async deleteSubject (subject) {
      if (!window.confirm(
        `Are you sure you want to delete "${subject.name}"?`
      )) {
        return
      }

      try {
        const response = await this.$axios.delete(
          `/admin/government-exam-subjects/${subject.id}`
        )

        this.notify(
          'success',
          response.data.message || 'Subject deleted successfully'
        )

        await this.loadSubjects()
      } catch (error) {
        console.error('Failed to delete subject:', error.response || error)

        const message =
          (error.response &&
            error.response.data &&
            error.response.data.message) ||
          'Failed to delete subject'

        this.notify('error', message)
      }
    }
  }
}
</script>

<style scoped>
.page-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 24px;
  margin: 0;
}
.page-subtitle {
  color: #94A3B8;
  font-size: 13.5px;
  margin: 4px 0 0;
}

.panel-card {
  background: rgba(17, 25, 45, 0.72) !important;
  border: 1px solid rgba(148, 163, 184, 0.14);
  border-radius: 14px;
}
.panel-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 15px;
}

.create-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  text-transform: none;
  box-shadow: none !important;
}

.dark-field ::v-deep .v-input__control .v-input__slot {
  background: rgba(255, 255, 255, 0.03) !important;
  border-radius: 8px;
}
.dark-field ::v-deep fieldset {
  border-color: rgba(148, 163, 184, 0.25) !important;
}
.dark-field ::v-deep input,
.dark-field ::v-deep textarea,
.dark-field ::v-deep .v-select__selection {
  color: #F1F5F9 !important;
}
.dark-field ::v-deep .v-label {
  color: #94A3B8 !important;
}
.dark-field.v-input--is-focused ::v-deep fieldset {
  border-color: #22D3EE !important;
}
.dark-field ::v-deep .v-icon {
  color: #64748B !important;
}

.dark-table {
  background: transparent !important;
}
.dark-table ::v-deep table {
  background: transparent;
}
.dark-table ::v-deep th {
  background: rgba(148, 163, 184, 0.05) !important;
  color: #94A3B8 !important;
  font-size: 11.5px !important;
  letter-spacing: 0.4px;
  text-transform: uppercase;
  border-bottom: 1px solid rgba(148, 163, 184, 0.14) !important;
}
.dark-table ::v-deep td {
  color: #E2E8F0 !important;
  border-bottom: 1px solid rgba(148, 163, 184, 0.08) !important;
  font-size: 13.5px;
}
.dark-table ::v-deep tbody tr:hover {
  background: rgba(255, 255, 255, 0.03) !important;
}
.dark-table ::v-deep .v-data-footer {
  color: #94A3B8 !important;
  border-top: 1px solid rgba(148, 163, 184, 0.12) !important;
}

.empty-text {
  color: #64748B;
}

.chip-green { background: rgba(52, 211, 153, 0.16) !important; color: #34D399 !important; }
.chip-red { background: rgba(248, 113, 113, 0.16) !important; color: #F87171 !important; }

.edit-btn {
  background: rgba(245, 158, 11, 0.12) !important;
  color: #F59E0B !important;
  text-transform: none;
  box-shadow: none !important;
}
.delete-btn {
  background: rgba(248, 113, 113, 0.12) !important;
  color: #F87171 !important;
  text-transform: none;
  box-shadow: none !important;
}

.dialog-card {
  background: #0F1729 !important;
  border: 1px solid rgba(148, 163, 184, 0.16);
}
.dialog-title {
  color: #F1F5F9;
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
}
.dialog-actions {
  border-top: 1px solid rgba(148, 163, 184, 0.1);
  padding-top: 12px;
}
.cancel-btn {
  color: #94A3B8 !important;
  text-transform: none;
}
.save-btn {
  background: linear-gradient(90deg, #22D3EE, #6366F1) !important;
  color: #0B1120 !important;
  font-weight: 700;
  text-transform: none;
}
</style>
