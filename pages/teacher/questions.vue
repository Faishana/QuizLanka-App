<template>
  <div>
    <QuestionBank />
  </div>
</template>

<script>
import QuestionBank from '~/pages/questions/index.vue'

export default {
  name: 'TeacherQuestionBank',
  layout: 'teacher',
  middleware: 'auth',
  components: {
    QuestionBank
  }
}
</script>
