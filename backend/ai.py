import os
import json
from dotenv import load_dotenv
from groq import Groq

load_dotenv()

GROQ_API_KEY = os.getenv("GROQ_API_KEY")
GROQ_MODEL = os.getenv("GROQ_MODEL", "llama-3.3-70b-versatile")

groq_client = Groq(api_key=GROQ_API_KEY)

def _call_groq(messages: list, temperature: float = 0.1, 
               max_tokens: int = 500) -> str:
    """Helper function to call Groq API"""
    response = groq_client.chat.completions.create(
        model=GROQ_MODEL,
        messages=messages,
        temperature=temperature,
        max_tokens=max_tokens
    )
    return response.choices[0].message.content.strip()

def _clean_json(text: str) -> str:
    """Remove markdown code blocks from JSON response"""
    text = text.replace("```json", "").replace("```", "").strip()
    # Find first { and last } to extract pure JSON
    start = text.find("{")
    end = text.rfind("}") + 1
    if start != -1 and end != 0:
        return text[start:end]
    return text

# AGENT 1: Content Moderation Agent
def moderate_content(content: str) -> dict:
    """
    Analyzes post content for harmful or abusive content.
    Uses Groq llama model.
    """
    prompt = f"""You are a content moderation AI for a social media platform.
Analyze this post and return ONLY a valid JSON object with no extra text outside the JSON.

Post: "{content}"

Return exactly this JSON structure:
{{
    "action": "allowed",
    "toxicity_score": 0,
    "flags": [],
    "reason": "brief explanation"
}}

action must be one of: allowed, flagged, rejected
toxicity_score must be a number between 0 and 100
flags is a list of strings describing issues found, empty list if none
allowed = clean content (score 0-30)
flagged = borderline content (score 31-60)
rejected = harmful or abusive content (score 61-100)"""
    try:
        result_text = _call_groq(
            [{"role": "user", "content": prompt}],
            temperature=0.1, max_tokens=200
        )
        result_text = _clean_json(result_text)
        return json.loads(result_text)
    except Exception as e:
        return {
            "action": "allowed",
            "toxicity_score": 0,
            "flags": [],
            "reason": f"Moderation check error: {str(e)}"
        }

# AGENT 2: Sentiment Analysis
def analyze_sentiment(text: str) -> str:
    """
    Returns positive, negative, or neutral for a comment.
    Uses Groq for fast classification.
    """
    prompt = f"""Analyze the sentiment of this text.
Text: "{text}"
Reply with ONLY one word: positive, negative, or neutral
Do not write anything else."""
    try:
        result = _call_groq(
            [{"role": "user", "content": prompt}],
            temperature=0.1, max_tokens=10
        )
        result = result.lower().strip()
        if result not in ['positive', 'negative', 'neutral']:
            return 'neutral'
        return result
    except Exception:
        return 'neutral'

# AGENT 3: Caption Generator
def generate_caption(idea: str, tone: str = "casual") -> dict:
    """
    Generates 3 post caption options based on idea and tone.
    """
    prompt = f"""You are a social media caption writer.
Generate 3 different captions for a post based on this idea.

Idea: "{idea}"
Tone: {tone}

Return ONLY a valid JSON object, no text outside the JSON:
{{
    "captions": [
        {{"text": "first caption here", "estimated_engagement": "high"}},
        {{"text": "second caption here", "estimated_engagement": "medium"}},
        {{"text": "third caption here", "estimated_engagement": "medium"}}
    ]
}}"""
    try:
        result_text = _call_groq(
            [{"role": "user", "content": prompt}],
            temperature=0.7, max_tokens=400
        )
        result_text = _clean_json(result_text)
        return json.loads(result_text)
    except Exception as e:
        return {
            "captions": [
                {"text": idea, "estimated_engagement": "medium"}
            ],
            "error": str(e)
        }

# AGENT 3: Hashtag Suggester
def suggest_hashtags(content: str) -> dict:
    """
    Suggests 5 relevant hashtags for post content.
    """
    prompt = f"""You are a social media hashtag expert.
Suggest 5 relevant hashtags for this post.

Post content: "{content}"

Return ONLY a valid JSON object, no text outside the JSON:
{{
    "hashtags": ["hashtag1", "hashtag2", "hashtag3", "hashtag4", "hashtag5"]
}}

Rules for hashtags:
- No # symbol, just the word
- All lowercase
- No spaces in hashtags
- Relevant to the content"""
    try:
        result_text = _call_groq(
            [{"role": "user", "content": prompt}],
            temperature=0.5, max_tokens=200
        )
        result_text = _clean_json(result_text)
        return json.loads(result_text)
    except Exception as e:
        return {"hashtags": [], "error": str(e)}

# AGENT 3: Engagement Assistant Chat
def chat_engagement_assistant(message: str,
                               conversation_history: list) -> str:
    """
    Multi-turn chat assistant for post engagement help.
    """
    messages = [
        {
            "role": "system",
            "content": """You are a helpful social media engagement assistant.
You help users write better posts, suggest captions, recommend hashtags,
and improve their content strategy. Be friendly, concise, and practical.
Keep responses under 200 words."""
        }
    ]
    for h in conversation_history:
        if isinstance(h, dict) and "role" in h and "content" in h:
            messages.append(h)
    messages.append({"role": "user", "content": message})
    try:
        return _call_groq(messages, temperature=0.7, max_tokens=400)
    except Exception as e:
        return f"Assistant temporarily unavailable: {str(e)}"

# AGENT 4: Analytics Performance Analysis
def analyze_user_performance(user_data: dict) -> str:
    """
    Analyzes user stats and returns actionable insights.
    """
    prompt = f"""You are a social media analytics expert.
Analyze this user performance data and give actionable advice.

Username: {user_data.get('username', 'User')}
Total Posts: {user_data.get('total_posts', 0)}
Total Likes Received: {user_data.get('total_likes_received', 0)}
Total Comments Received: {user_data.get('total_comments_received', 0)}
Average Likes Per Post: {user_data.get('avg_likes_per_post', 0)}
Follower Count: {user_data.get('follower_count', 0)}
Following Count: {user_data.get('following_count', 0)}

Provide:
1. Performance summary in 2 sentences
2. Top 2 strengths
3. Top 2 areas to improve
4. 3 specific recommendations

Be encouraging and data-driven. Keep response under 300 words."""
    try:
        return _call_groq(
            [{"role": "user", "content": prompt}],
            temperature=0.6, max_tokens=500
        )
    except Exception as e:
        return f"Analytics unavailable: {str(e)}"

# AGENT 4: Analytics Chat
def chat_analytics_assistant(message: str,
                              user_data: dict,
                              conversation_history: list) -> str:
    """
    Multi-turn chat for analytics questions about user performance.
    """
    system_content = f"""You are a social media analytics assistant.
You have access to this user performance data:
- Total Posts: {user_data.get('total_posts', 0)}
- Total Likes: {user_data.get('total_likes_received', 0)}
- Avg Likes Per Post: {user_data.get('avg_likes_per_post', 0)}
- Followers: {user_data.get('follower_count', 0)}
- Following: {user_data.get('following_count', 0)}
Answer questions about their performance. Be data-driven and helpful.
Keep responses under 200 words."""
    messages = [{"role": "system", "content": system_content}]
    for h in conversation_history:
        if isinstance(h, dict) and "role" in h and "content" in h:
            messages.append(h)
    messages.append({"role": "user", "content": message})
    try:
        return _call_groq(messages, temperature=0.6, max_tokens=400)
    except Exception as e:
        return f"Analytics assistant unavailable: {str(e)}"

# AGENT 2: Recommendation Agent
def get_user_recommendations(user_data: dict,
                              available_users: list,
                              recent_posts: list) -> dict:
    """
    Recommends users to follow and posts to read.
    """
    users_summary = [
        {"user_id": u.get("user_id"), 
         "username": u.get("username"),
         "followers": u.get("follower_count", 0)}
        for u in available_users[:5]
    ]
    posts_summary = [
        {"post_id": p.get("post_id"),
         "content": str(p.get("content", ""))[:50],
         "likes": p.get("like_count", 0)}
        for p in recent_posts[:5]
    ]
    prompt = f"""You are a social media recommendation engine.
Recommend who to follow and what posts to read.

User interests: {user_data.get('interests', 'general')}
Available users: {json.dumps(users_summary)}
Recent posts: {json.dumps(posts_summary)}

Return ONLY a valid JSON object, no text outside the JSON:
{{
    "recommended_user_ids": [1, 2],
    "recommended_post_ids": [1, 2],
    "reason": "brief explanation"
}}

Only include user_ids and post_ids from the data provided above."""
    try:
        result_text = _call_groq(
            [{"role": "user", "content": prompt}],
            temperature=0.3, max_tokens=200
        )
        result_text = _clean_json(result_text)
        return json.loads(result_text)
    except Exception as e:
        return {
            "recommended_user_ids": [],
            "recommended_post_ids": [],
            "reason": f"Recommendations unavailable: {str(e)}"
        }
