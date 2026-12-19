<template>
  <div class="dash">
    <!-- ============ WELCOME ============ -->
    <section class="welcome">
      <span class="avatar">{{ initials }}</span>
      <div class="welcome-text">
        <h1 class="page-title">
          Welcome back, {{ firstName }}
        </h1>
        <p class="page-subtitle">
          {{ user.email || 'QuizLanka AI Teacher Portal' }}
        </p>
      </div>
      <span class="count-pill">
        <v-icon size="16">mdi-key-outline</v-icon>
        {{ permissions.length }}
        {{ permissions.length === 1 ? 'tool' : 'tools' }} enabled
      </span>
    </section>

    <!-- ============ TOOLS ============ -->
    <section v-if="tools.length" aria-labelledby="tools-heading">
      <h2 id="tools-heading" class="section-title">
        Your tools
      </h2>
      <p class="section-sub">
        Everything your administrator has enabled for you. Pick one to get started.
      </p>

      <div class="tool-grid">
        <nuxt-link
          v-for="tool in tools"
          :key="tool.permission"
          :to="tool.route"
          class="tool-card"
        >
          <span class="tool-icon">
            <v-icon size="22">{{ tool.icon }}</v-icon>
          </span>
          <span class="tool-body">
            <span class="tool-title">{{ tool.title }}</span>
            <span class="tool-desc">{{ tool.description }}</span>
          </span>
          <v-icon class="tool-arrow" size="20">
            mdi-arrow-right
          </v-icon>
        </nuxt-link>
      </div>
    </section>

    <!-- Other access we have no page for -->
    <section v-if="otherPermissions.length" class="mt-6">
      <h2 class="section-title">
        Other access
      </h2>
      <div class="chips">
        <span v-for="name in otherPermissions" :key="name" class="chip">
          {{ formatPermission(name) }}
        </span>
      </div>
    </section>

    <!-- ============ EMPTY ============ -->
    <section v-if="!permissions.length" class="empty-card">
      <v-icon size="44" class="empty-icon">
        mdi-lock-outline
      </v-icon>
      <div class="empty-title">
        No tools yet
      </div>
      <p class="empty-text">
        No additional permissions have been assigned. Please contact your administrator.
      </p>
    </section>
  </div>
</template>

<script>
export default {
  layout: 'teacher',
  middleware: 'auth',

  data () {
    return {
      user: {},
      permissions: [],

      // Matches the menu in the teacher layout.
      toolCatalog: [
        {
          title: 'Manual Quiz Entry',
          icon: 'mdi-pencil-plus',
          permission: 'manual_quiz_entry',
          route: '/teacher/manual-quiz-entry',
          description: 'Type in your own questions and build a quiz.'
        },
        {
          title: 'Approved Quizzes',
          icon: 'mdi-check-decagram-outline',
          permission: 'approved_quizzes',
          route: '/teacher/approved-quizzes',
          description: 'Browse quizzes that have been approved.'
        },
        {
          title: 'AI Chatbot',
          icon: 'mdi-robot-outline',
          permission: 'ai_chatbot',
          route: '/teacher/ai-chatbot',
          description: 'Ask the AI assistant for help with your teaching.'
        },
        {
          title: 'AI Question Generation',
          icon: 'mdi-auto-fix',
          permission: 'ai_question_generation',
          route: '/teacher/ai-question-generation',
          description: 'Generate questions automatically.'
        },
        {
          title: 'Final Paper Generation',
          icon: 'mdi-file-document-edit-outline',
          permission: 'final_paper_generation',
          route: '/teacher/final-paper-generation',
          description: 'Put together a complete exam paper.'
        },
        {
          title: 'Paper Download',
          icon: 'mdi-download',
          permission: 'paper_download',
          route: '/teacher/paper-download',
          description: 'Download exam papers.'
        },
        {
          title: 'Quiz PDF Download',
          icon: 'mdi-file-pdf-box',
          permission: 'quiz_pdf_download',
          route: '/teacher/quiz-pdf-download',
          description: 'Download quizzes as PDF files.'
        },
        {
          title: 'Answer Sheet Download',
          icon: 'mdi-clipboard-list-outline',
          permission: 'answer_sheet_download',
          route: '/teacher/answer-sheet-download',
          description: 'Download answer sheets for marking.'
        }
      ]
    }
  },

  computed: {
    tools () {
      return this.toolCatalog.filter(tool =>
        this.permissions.includes(tool.permission)
      )
    },

    otherPermissions () {
      const known = this.toolCatalog.map(tool => tool.permission)

      return this.permissions.filter(name => !known.includes(name))
    },

    firstName () {
      const name = (this.user && this.user.name) || ''

      return name.trim().split(/\s+/)[0] || 'Teacher'
    },

    initials () {
      const name = (this.user && this.user.name) || 'Teacher'

      return name
        .split(/\s+/)
        .filter(Boolean)
        .slice(0, 2)
        .map(part => part.charAt(0).toUpperCase())
        .join('')
    }
  },

  mounted () {
    try {
      const rawUser = localStorage.getItem('user') ||
        sessionStorage.getItem('user')

      const rawPermissions = localStorage.getItem('permissions') ||
        sessionStorage.getItem('permissions')

      this.user = rawUser ? JSON.parse(rawUser) : {}
      this.permissions = rawPermissions
        ? JSON.parse(rawPermissions)
        : []
    } catch (error) {
      this.user = {}
      this.permissions = []
    }
  },

  methods: {
    formatPermission (name) {
      return (name || '')
        .replace(/_/g, ' ')
        .replace(/\b\w/g, letter => letter.toUpperCase())
    }
  }
}
</script>

<style scoped>
.dash { max-width: 1100px; }

.welcome {
  display: flex;
  align-items: center;
  gap: 16px;
  flex-wrap: wrap;
  padding: 20px 22px;
  margin-bottom: 28px;
  background: var(--ql-surface, #fff);
  border: 1px solid var(--ql-border, rgba(15, 23, 42, 0.1));
  border-radius: 16px;
}
.avatar {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 56px;
  height: 56px;
  border-radius: 50%;
  background: linear-gradient(135deg, #22D3EE, #6366F1);
  color: #0B1120;
  font-size: 19px;
  font-weight: 700;
}
.welcome-text { flex: 1 1 240px; min-width: 0; }
.page-title {
  color: var(--ql-text, #0F172A);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 700;
  font-size: 24px;
  line-height: 1.25;
  margin: 0;
}
.page-subtitle { color: var(--ql-muted, #475569); font-size: 14px; margin: 4px 0 0; word-break: break-word; }

.count-pill {
  display: inline-flex;
  align-items: center;
  gap: 6px;
  padding: 6px 14px;
  border-radius: 999px;
  background: var(--ql-accent-soft, rgba(14, 116, 144, 0.1));
  color: var(--ql-accent, #0E7490);
  font-size: 13px;
  font-weight: 600;
}
.count-pill .v-icon { color: inherit !important; }

.section-title {
  color: var(--ql-text, #0F172A);
  font-family: 'Sora', 'Poppins', sans-serif;
  font-weight: 600;
  font-size: 17px;
  margin: 0;
}
.section-sub { color: var(--ql-muted, #475569); font-size: 13.5px; margin: 4px 0 16px; }

.tool-grid {
  display: grid;
  grid-template-columns: repeat(auto-fill, minmax(290px, 1fr));
  gap: 14px;
}
.tool-card {
  display: flex;
  align-items: center;
  gap: 14px;
  padding: 16px;
  background: var(--ql-surface, #fff);
  border: 1px solid var(--ql-border, rgba(15, 23, 42, 0.1));
  border-radius: 14px;
  text-decoration: none;
  transition: border-color 0.15s ease, transform 0.15s ease, background 0.15s ease;
}
.tool-card:hover {
  border-color: var(--ql-accent, #0E7490);
  background: var(--ql-hover, rgba(15, 23, 42, 0.04));
  transform: translateY(-1px);
}
.tool-card:focus-visible { outline: 2px solid var(--ql-accent, #0E7490); outline-offset: 2px; }
.tool-icon {
  flex: 0 0 auto;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 44px;
  height: 44px;
  border-radius: 12px;
  background: var(--ql-accent-soft, rgba(14, 116, 144, 0.1));
  color: var(--ql-accent, #0E7490);
}
.tool-icon .v-icon { color: inherit !important; }
.tool-body { flex: 1; min-width: 0; display: flex; flex-direction: column; }
.tool-title { color: var(--ql-text, #0F172A); font-size: 14.5px; font-weight: 600; }
.tool-desc { color: var(--ql-muted, #475569); font-size: 12.5px; line-height: 1.45; margin-top: 2px; }
.tool-arrow { color: var(--ql-faint, #64748B) !important; transition: transform 0.15s ease; }
.tool-card:hover .tool-arrow { transform: translateX(3px); color: var(--ql-accent, #0E7490) !important; }

.chips { display: flex; flex-wrap: wrap; gap: 8px; margin-top: 10px; }
.chip {
  padding: 4px 12px;
  border-radius: 999px;
  background: var(--ql-accent-soft, rgba(14, 116, 144, 0.1));
  color: var(--ql-accent, #0E7490);
  font-size: 12.5px;
  font-weight: 600;
}

.empty-card {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding: 44px 20px;
  background: var(--ql-surface, #fff);
  border: 1px dashed var(--ql-border, rgba(15, 23, 42, 0.18));
  border-radius: 16px;
}
.empty-icon { color: var(--ql-faint, #64748B) !important; }
.empty-title { color: var(--ql-text, #0F172A); font-weight: 600; font-size: 16px; margin-top: 10px; }
.empty-text { color: var(--ql-muted, #475569); font-size: 13.5px; max-width: 380px; margin: 4px 0 0; }

@media (prefers-reduced-motion: reduce) {
  .tool-card,
  .tool-arrow { transition: none; }
  .tool-card:hover { transform: none; }
}
</style>
