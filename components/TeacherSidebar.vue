
<template>
  <v-navigation-drawer app permanent>
    <v-list dense nav>
      <v-subheader>
        TEACHER MENU
      </v-subheader>

      <v-list-item
        v-for="item in visibleMenuItems"
        :key="item.permission"
        :to="item.route"
        link
      >
        <v-list-item-icon>
          <v-icon>{{ item.icon }}</v-icon>
        </v-list-item-icon>

        <v-list-item-content>
          <v-list-item-title>
            {{ item.title }}
          </v-list-item-title>
        </v-list-item-content>
      </v-list-item>

      <v-divider class="my-2" />

      <v-list-item @click="logout">
        <v-list-item-icon>
          <v-icon>mdi-logout</v-icon>
        </v-list-item-icon>

        <v-list-item-title>
          Logout
        </v-list-item-title>
      </v-list-item>
    </v-list>
  </v-navigation-drawer>
</template>

<script>
export default {
  data () {
    return {
      menuItems: [
        {
          title: 'Manual Quiz Entry',
          permission: 'manual_quiz_entry',
          route: '/teacher/manual-quiz-entry',
          icon: 'mdi-file-document-edit'
        },
        {
          title: 'Quiz Edit',
          permission: 'quiz_edit',
          route: '/teacher/quiz-edit',
          icon: 'mdi-pencil'
        },
        {
          title: 'Approved Quizzes',
          permission: 'approved_quizzes',
          route: '/teacher/approved-quizzes',
          icon: 'mdi-check-circle'
        },
        {
          title: 'AI Chatbot',
          permission: 'ai_chatbot',
          route: '/teacher/ai-chatbot',
          icon: 'mdi-robot'
        },
        {
          title: 'AI Question Generation',
          permission: 'ai_question_generation',
          route: '/teacher/ai-question-generation',
          icon: 'mdi-brain'
        },
        {
          title: 'Final Paper Generation',
          permission: 'final_paper_generation',
          route: '/teacher/final-paper-generation',
          icon: 'mdi-file-document'
        },
        {
          title: 'Paper Download',
          permission: 'paper_download',
          route: '/teacher/paper-download',
          icon: 'mdi-download'
        },
        {
          title: 'Quiz PDF Download',
          permission: 'quiz_pdf_download',
          route: '/teacher/quiz-pdf-download',
          icon: 'mdi-file-pdf-box'
        },
        {
          title: 'Answer Sheet Download',
          permission: 'answer_sheet_download',
          route: '/teacher/answer-sheet-download',
          icon: 'mdi-clipboard-check'
        }
      ]
    }
  },

  computed: {
    permissions () {
      if (!process.client) {
        return []
      }

      const raw = localStorage.getItem('permissions') ||
        sessionStorage.getItem('permissions')

      try {
        return raw ? JSON.parse(raw) : []
      } catch (error) {
        return []
      }
    },

    visibleMenuItems () {
      return this.menuItems.filter(item =>
        this.permissions.includes(item.permission)
      )
    }
  },

  methods: {
    logout () {
      this.$store.commit('auth/SET_TOKEN', null)
      this.$store.commit('auth/SET_USER', null)

      localStorage.clear()
      sessionStorage.clear()

      this.$router.push('/login')
    }
  }
}
</script>
