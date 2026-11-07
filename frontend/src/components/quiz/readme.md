# quizTemplates.json works
quizTemplates.json is the base template for the quiz questions. We're currently static right now so it will only take hardcoded questions, but once AI Integration is implemented, the flow goes like:

# Static (Current)
finalizedNotes -> quizService.js -> read quizTemplates.json -> inject questions

# Full AI
finalizedNotes -> fetch('api/generate-quiz') -> LLM generates JSON -> Returns questions array