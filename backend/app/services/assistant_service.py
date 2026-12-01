import re
from uuid import UUID

from sqlalchemy import or_, select
from sqlalchemy.orm import Session

from app.models.knowledge_article import KnowledgeArticle

STOP_WORDS = {
    "the",
    "and",
    "for",
    "with",
    "what",
    "how",
    "why",
    "can",
    "could",
    "would",
    "should",
    "does",
    "this",
    "that",
    "from",
    "have",
    "has",
    "help",
    "please",
    "need",
    "want",
    "about",
    "when",
    "where",
    "which",
    "are",
    "was",
    "were",
    "you",
    "your",
    "its",
    "not",
}


def extract_keywords(message: str) -> list[str]:
    words = re.findall(r"[a-zA-Z0-9]{3,}", message.lower())

    keywords = []
    for word in words:
        if word not in STOP_WORDS and word not in keywords:
            keywords.append(word)

    return keywords[:8]


def build_assistant_response(
    db: Session,
    organisation_id: UUID,
    message: str,
) -> dict:
    keywords = extract_keywords(message)

    if keywords:
        conditions = []

        for keyword in keywords:
            search_pattern = f"%{keyword}%"

            conditions.extend(
                [
                    KnowledgeArticle.title.ilike(search_pattern),
                    KnowledgeArticle.summary.ilike(search_pattern),
                    KnowledgeArticle.content.ilike(search_pattern),
                ]
            )

        statement = (
            select(KnowledgeArticle)
            .where(
                KnowledgeArticle.organisation_id == organisation_id,
                KnowledgeArticle.status == "PUBLISHED",
                or_(*conditions),
            )
            .order_by(KnowledgeArticle.updated_at.desc())
            .limit(10)
        )

        articles = list(db.scalars(statement).all())

        articles.sort(
            key=lambda article: sum(
                keyword
                in (
                    f"{article.title} {article.summary or ''} {article.content}"
                ).lower()
                for keyword in keywords
            ),
            reverse=True,
        )

        articles = articles[:3]
    else:
        articles = []

    if articles:
        answer_parts = [
            (
                "I found relevant published Knowledge Base information. "
                "Here are the details:"
            )
        ]

        sources = []

        for article in articles:
            content_excerpt = article.content.strip()[:1200]

            answer_parts.append(
                f"**{article.title}**\n{article.summary or ''}\n{content_excerpt}"
            )

            sources.append(
                {
                    "article_id": article.id,
                    "title": article.title,
                    "summary": article.summary,
                }
            )

        return {
            "message": message,
            "answer": "\n\n".join(answer_parts),
            "sources": sources,
            "response_type": "KNOWLEDGE_BASE",
            "requires_human_review": True,
        }

    return {
        "message": message,
        "answer": (
            "I couldn't find a matching published Knowledge Base article. "
            "Let's start with these general troubleshooting steps:\n\n"
            "1. Identify the exact error message or unexpected behaviour.\n"
            "2. Check whether the issue affects one user or multiple users.\n"
            "3. Check relevant network connectivity and application status.\n"
            "4. If appropriate, restart the affected application and try again.\n"
            "5. Record any error messages and recent changes before escalating "
            "the issue to your IT support team.\n\n"
            "Please share the application or device involved and any error "
            "message so I can help narrow down the problem."
        ),
        "sources": [],
        "response_type": "BUILT_IN_GUIDANCE",
        "requires_human_review": True,
    }
