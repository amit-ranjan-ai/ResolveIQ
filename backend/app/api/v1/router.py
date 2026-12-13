from fastapi import APIRouter

from app.api.v1.ai import router as ai_router
from app.api.v1.assistant import router as assistant_router
from app.api.v1.auth import router as auth_router
from app.api.v1.categories import router as categories_router
from app.api.v1.global_search import router as global_search_router
from app.api.v1.knowledge_articles import router as knowledge_articles_router
from app.api.v1.notification_websocket import router as notification_websocket_router
from app.api.v1.notifications import router as notifications_router
from app.api.v1.organisations import router as organisations_router
from app.api.v1.reports import router as reports_router
from app.api.v1.sla_dashboard import router as sla_dashboard_router
from app.api.v1.sla_policies import router as sla_policies_router
from app.api.v1.team_memberships import router as team_memberships_router
from app.api.v1.teams import router as teams_router
from app.api.v1.ticket_activities import router as ticket_activities_router
from app.api.v1.ticket_attachments import router as ticket_attachments_router
from app.api.v1.ticket_comments import router as ticket_comments_router
from app.api.v1.ticket_escalations import router as ticket_escalations_router
from app.api.v1.ticket_sla import router as ticket_sla_router
from app.api.v1.tickets import router as tickets_router
from app.api.v1.users import router as users_router

api_router = APIRouter()

api_router.include_router(auth_router)
api_router.include_router(organisations_router)
api_router.include_router(teams_router)
api_router.include_router(team_memberships_router)
api_router.include_router(tickets_router)
api_router.include_router(users_router)
api_router.include_router(ticket_comments_router)
api_router.include_router(ticket_attachments_router)
api_router.include_router(ticket_activities_router)
api_router.include_router(ticket_sla_router)
api_router.include_router(sla_dashboard_router)
api_router.include_router(reports_router)
api_router.include_router(sla_policies_router)
api_router.include_router(ticket_escalations_router)
api_router.include_router(notifications_router)
api_router.include_router(notification_websocket_router)
api_router.include_router(categories_router)
api_router.include_router(knowledge_articles_router)
api_router.include_router(global_search_router)
api_router.include_router(ai_router)
api_router.include_router(assistant_router)


@api_router.get("/status")
def api_status():
    return {
        "message": "ResolveIQ API v1 is working",
        "status": "healthy",
        "version": "v1",
    }
