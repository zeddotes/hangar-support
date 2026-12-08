import { createRouter, createWebHistory } from "vue-router"
import DashboardView from "./views/DashboardView.vue"
import FeedbackDirectoryView from "./views/FeedbackDirectoryView.vue"
import NewFeedbackView from "./views/NewFeedbackView.vue"
import TicketDetailView from "./views/TicketDetailView.vue"

export const router = createRouter({
  history: createWebHistory(),
  routes: [
    { path: "/", name: "dashboard", component: DashboardView },
    { path: "/feedback", name: "feedback", component: FeedbackDirectoryView },
    { path: "/feedback/new", name: "new-feedback", component: NewFeedbackView },
    { path: "/tickets/:id", name: "ticket", component: TicketDetailView },
    { path: "/:pathMatch(.*)*", redirect: "/" },
  ],
})
