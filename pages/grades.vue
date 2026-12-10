<template>
  <div>
    <div class="mb-6">
      <h1 class="page-title">
        Grades
      </h1>
      <p class="page-subtitle">
        Manage grade levels, MCQ time limits and question counts.
      </p>
    </div>

    <v-card class="panel-card" flat>
      <v-card-title class="panel-title d-flex align-center flex-wrap">
        Grades List

        <v-spacer />

        <v-text-field
          v-model="search"
          append-icon="mdi-magnify"
          label="Search Grades"
          outlined
          dense
          hide-details
          class="dark-field mr-4"
          style="max-width: 280px"
        />

        <v-btn class="create-btn" @click="openCreateDialog">
          <v-icon left size="18">
            mdi-plus
          </v-icon>
          Add Grade
        </v-btn>
      </v-card-title>

      <v-data-table
        :headers="headers"
        :items="grades"
        :search="search"
        :loading="loading"
        class="dark-table"
      >
        <template #item.mcq_duration_minutes="{ item }">
          <v-chip small color="blue" outlined>
            {{ item.mcq_duration_minutes }} Minutes
          </v-chip>
        </template>

        <template #item.mcq_question_count="{ item }">
          <v-chip small color="purple" outlined>
            {{ item.mcq_question_count }} Questions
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
          <v-btn small class="subjects-btn mr-2" @click="viewSubjects(item)">
            Subjects
          </v-btn>

          <v-btn small class="edit-btn mr-2" @click="editGrade(item)">
            Edit
          </v-btn>

          <v-btn small class="delete-btn" @click="deleteGrade(item)">
            Delete
          </v-btn>
        </template>

        <template #no-data>
          <div class="text-center pa-8 empty-text">
            No grades found
          </div>
        </template>
      </v-data-table>
    </v-card>

    <!-- Create / Edit Grade Dialog -->
    <v-dialog v-model="createDialog" max-width="650">
      <v-card class="dialog-card">
        <v-card-title class="dialog-title">
          {{ form.id ? 'Edit Grade' : 'Create Grade' }}
        </v-card-title>

        <v-card-text>
          <v-text-field
            v-model="form.translations.si.name"
            label="Grade Name (Sinhala)"
            placeholder="උදා: 10 ශ්‍රේණිය"
            outlined
            required
            class="dark-field mt-4"
          />

          <v-text-field
            v-model="form.translations.ta.name"
            label="Grade Name (Tamil)"
            placeholder="உதாரணம்: தரம் 10"
            outlined
            required
            class="dark-field"
          />

          <v-text-field
            v-model="form.translations.en.name"
            label="Grade Name (English)"
            placeholder="Example: Grade 10"
            outlined
            required
            class="dark-field"
          />

          <v-select
            v-model="form.category"
            :items="categoryOptions"
            item-text="text"
            item-value="value"
            label="Category"
            outlined
            required
            class="dark-field"
          />

          <v-divider class="my-4" />

          <h3 class="mb-3">
            MCQ Quiz Settings
          </h3>

          <v-text-field
            v-model.number="form.mcq_duration_minutes"
            label="MCQ Time Limit (Minutes)"
            type="number"
            min="1"
            max="300"
            outlined
            required
            class="dark-field"
            hint="Time allowed for each quiz level"
            persistent-hint
          />

          <v-text-field
            v-model.number="form.mcq_question_count"
            label="MCQ Question Count"
            type="number"
            min="1"
            max="200"
            outlined
            required
            class="dark-field mt-4"
            hint="Number of questions assigned to each quiz level"
            persistent-hint
          />

          <v-switch
            v-model="form.is_active"
            label="Active"
            color="#22D3EE"
            class="dark-switch mt-4"
          />
        </v-card-text>

        <v-card-actions class="dialog-actions">
          <v-spacer />

          <v-btn text class="cancel-btn" @click="createDialog = false">
            Cancel
          </v-btn>

          <v-btn
            class="save-btn"
            :loading="saving"
            @click="saveGrade"
          >
            Save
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
      createDialog: false,

      grades: [],
      search: '',

      categoryOptions: [
        { text: 'Primary', value: 'primary' },
        { text: 'O/L', value: 'ol' },
        { text: 'A/L', value: 'al' },
        { text: 'Government Exam', value: 'gov' }
      ],

      form: {
        id: null,
        translations: {
          si: { name: '' },
          ta: { name: '' },
          en: { name: '' }
        },
        category: '',
        sort_order: 0,
        mcq_duration_minutes: 45,
        mcq_question_count: 40,
        is_active: true
      },

      headers: [
        { text: 'ID', value: 'id' },
        { text: 'Name', value: 'name' },
        { text: 'Category', value: 'category' },
        { text: 'MCQ Time', value: 'mcq_duration_minutes' },
        { text: 'Questions', value: 'mcq_question_count' },
        { text: 'Status', value: 'is_active' },
        { text: 'Actions', value: 'actions', sortable: false }
      ]
    }
  },

  async mounted () {
    await this.$nextTick()

    if (!this.$store.state.auth.token) {
      return
    }

    await this.loadGrades()
  },

  methods: {
    async loadGrades () {
      try {
        this.loading = true

        const response = await this.$axios.get('/admin/grades')
        this.grades = response.data.data
      } catch (error) {
        console.error('Failed to load grades:', error)
        alert('Failed to load grades')
      } finally {
        this.loading = false
      }
    },

    viewSubjects (grade) {
      if (grade.category === 'gov') {
        this.$router.push({
          path: '/Government%20Exams/government-exam-subjects'
        })
      } else {
        this.$router.push({
          path: '/subjects',
          query: {
            grade: grade.id
          }
        })
      }
    },

    openCreateDialog () {
      this.form = {
        id: null,
        translations: {
          si: { name: '' },
          ta: { name: '' },
          en: { name: '' }
        },
        category: '',
        sort_order: 0,
        mcq_duration_minutes: 45,
        mcq_question_count: 40,
        is_active: true
      }

      this.createDialog = true
    },

    editGrade (grade) {
      this.form = {
        id: grade.id,

        translations: {
          si: {
            name: grade.translations?.si?.name || ''
          },
          ta: {
            name: grade.translations?.ta?.name || ''
          },
          en: {
            name: grade.translations?.en?.name || grade.name || ''
          }
        },

        category: grade.category,
        sort_order: grade.sort_order,
        mcq_duration_minutes: Number(grade.mcq_duration_minutes || 45),
        mcq_question_count: Number(grade.mcq_question_count || 40),
        is_active: !!grade.is_active
      }

      this.createDialog = true
    },

    async saveGrade () {
      const translations = this.form.translations

      if (!translations.si.name.trim()) {
        alert('Sinhala grade name is required')
        return
      }

      if (!translations.ta.name.trim()) {
        alert('Tamil grade name is required')
        return
      }

      if (!translations.en.name.trim()) {
        alert('English grade name is required')
        return
      }

      if (!this.form.category) {
        alert('Category is required')
        return
      }

      if (
        !Number.isInteger(this.form.mcq_duration_minutes) ||
        this.form.mcq_duration_minutes < 1 ||
        this.form.mcq_duration_minutes > 300
      ) {
        alert('MCQ time must be between 1 and 300 minutes')
        return
      }

      if (
        !Number.isInteger(this.form.mcq_question_count) ||
        this.form.mcq_question_count < 1 ||
        this.form.mcq_question_count > 200
      ) {
        alert('Question count must be between 1 and 200')
        return
      }

      this.saving = true

      try {
        const payload = {
          translations: {
            si: {
              name: translations.si.name.trim()
            },
            ta: {
              name: translations.ta.name.trim()
            },
            en: {
              name: translations.en.name.trim()
            }
          },

          category: this.form.category,
          sort_order: this.form.sort_order,
          mcq_duration_minutes: this.form.mcq_duration_minutes,
          mcq_question_count: this.form.mcq_question_count,
          is_active: this.form.is_active
        }

        if (this.form.id) {
          await this.$axios.put(
            `/admin/grades/${this.form.id}`,
            payload
          )

          alert('Grade updated successfully')
        } else {
          await this.$axios.post(
            '/admin/grades',
            payload
          )

          alert('Grade created successfully')
        }

        this.createDialog = false
        await this.loadGrades()
      } catch (error) {
        console.error('Failed to save grade:', error)

        if (error.response?.data?.errors) {
          const errors = error.response.data.errors
          const firstError = Object.values(errors)[0]
          alert(firstError[0])
        } else if (error.response?.data?.message) {
          alert(error.response.data.message)
        } else {
          alert('Failed to save grade')
        }
      } finally {
        this.saving = false
      }
    },

    async deleteGrade (grade) {
      if (!window.confirm(`Are you sure you want to delete "${grade.name}"?`)) {
        return
      }

      try {
        await this.$axios.delete(`/admin/grades/${grade.id}`)
        alert('Grade deleted successfully')
        await this.loadGrades()
      } catch (error) {
        console.error('Failed to delete grade:', error)

        if (error.response?.data?.message) {
          alert(error.response.data.message)
        } else {
          alert('Failed to delete grade')
        }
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
.dark-field ::v-deep .v-select__selection
{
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

.dark-switch ::v-deep label {
  color: #CBD5E1 !important;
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

.subjects-btn {
  background: rgba(34, 211, 238, 0.12) !important;
  color: #22D3EE !important;
  text-transform: none;
  box-shadow: none !important;
}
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
