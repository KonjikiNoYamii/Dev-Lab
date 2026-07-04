import { api } from './auth'

export interface TechArticle {
  id: string
  title: string
  content: string
  quizQuestion: string
  quizOptions: string[]
  quizCorrectIndex: number
  quizExplanation?: string
  author?: { id: string; name: string; avatar: string }
  tags: string[]
  category: string
  createdAt: string
}

export async function getTechArticles(): Promise<TechArticle[]> {
  return api('/api/tech-articles')
}

export async function getMyTechQuizResults(): Promise<Record<string, boolean>> {
  return api('/api/tech-articles/my-results')
}

export async function submitTechArticleQuiz(id: string, answerIndex: number): Promise<{
  correct: boolean
  correctIndex: number
  explanation: string
  alreadyCompleted: boolean
}> {
  return api(`/api/tech-articles/${id}/quiz`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ answerIndex }),
  })
}
