import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import { handleMentorshipRequest } from './server/mentorshipRouter.js'

const mentorshipApiPlugin = () => ({
  name: 'solupers-mentorship-api',
  configureServer(server) {
    server.middlewares.use(async (req, res, next) => {
      try {
        const handled = await handleMentorshipRequest(req, res)
        if (!handled) next()
      } catch (err) {
        next(err)
      }
    })
  },
})

// https://vite.dev/config/
export default defineConfig({
  plugins: [react(), mentorshipApiPlugin()],
})
