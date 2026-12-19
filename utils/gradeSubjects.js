export async function loadGradeSubjects (axios, gradeId, stream) {
  const { data } = await axios.$get(`/admin/grades/${gradeId}/lesson-subjects`)
  if (!stream) { return data }

  // The grade relationship returns its own stream assignments as JSON.
  return data.filter((subject) => {
    let streams = subject.pivot && subject.pivot.al_streams
    if (typeof streams === 'string') {
      try {
        streams = JSON.parse(streams)
      } catch {
        return false
      }
    }
    return Array.isArray(streams) && streams.includes(stream)
  })
}
