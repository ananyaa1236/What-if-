"""Modular AI Scenario Creator service.

Design rule (non-negotiable):
- AI interprets natural-language questions into STRUCTURED simulation parameters only.
- AI NEVER calculates or fabricates numerical simulation outcomes.
- All results must be computed later by deterministic backend simulation modules.
- When no external AI provider credentials are configured, a transparent deterministic
  Demo Parser maps supported natural-language queries and honestly flags unsupported ones.
"""

import json
import re
from typing import Any

import httpx

from app.config import get_settings
from app.services.simulation_engine import simulation_engine


def _extract_number(pattern: str, text: str) -> float | None:
    match = re.search(pattern, text, re.IGNORECASE)
    if not match:
        return None
    raw = match.group(1).replace(",", "")
    try:
        return float(raw)
    except ValueError:
        return None


def _clamp(val: float, min_val: float, max_val: float) -> float:
    return max(min_val, min(max_val, val))


def _has_any(text: str, keywords: list[str]) -> bool:
    """Match keywords on word boundaries so e.g. 'bus' never matches 'business'."""
    for kw in keywords:
        pattern = r"\b" + re.escape(kw) + r"\b"
        if re.search(pattern, text, re.IGNORECASE):
            return True
    return False


def _demo_parse(prompt: str) -> dict[str, Any]:
    """Deterministic fallback parser used when AI_API_KEY is not configured."""
    text = prompt.strip().lower()

    # 1. Public transport / private vehicles / traffic commute
    if _has_any(text, ["public transport", "private vehicle", "private vehicles", "car", "cars", "commute", "commuters", "traffic", "transit", "bus", "buses", "metro"]):
        sim = simulation_engine.get_simulation("public-transport")
        params = sim.get_defaults()
        assumptions: list[str] = []

        pct = _extract_number(r"(\d+(?:\.\d+)?)\s*%", text)
        if pct is not None:
            params["shift_to_transit_pct"] = round(_clamp(pct, 0, 50), 0)
        else:
            assumptions.append("No shift percentage detected; defaulted to 20% of private car commuters.")

        commuters_k = _extract_number(r"(\d+(?:\.\d+)?)\s*(?:k|thousand)\s*(?:commuter|people|resident)", text)
        if commuters_k is not None:
            params["city_commuters_k"] = round(_clamp(commuters_k, 10, 1000), 0)
        else:
            assumptions.append("Assumed a mid-sized corridor of 100,000 daily commuters.")

        km = _extract_number(r"(\d+(?:\.\d+)?)\s*km", text)
        if km is not None:
            params["avg_roundtrip_km"] = round(_clamp(km, 4, 50), 0)
        else:
            assumptions.append("Assumed a 16 km average round-trip daily commute.")

        assumptions.append("Current private car mode share defaulted to 55% over 240 commute days/year.")
        return {
            "status": "parsed",
            "mode": "demo",
            "simulation_id": sim.id,
            "simulation_title": sim.title,
            "domain": sim.category,
            "confidence_label": "Pattern matched (Demo Mode)",
            "interpretation": (
                f"Mapped your question to the Public Transport Shift model with "
                f"{params['shift_to_transit_pct']:.0f}% of car commuters shifting to transit."
            ),
            "suggested_parameters": params,
            "required_variables": [p.to_dict() for p in sim.get_parameters()],
            "illustrative_assumptions": assumptions,
            "warnings": [
                "Verify commute distance, city size, and car share before running — defaults are illustrative."
            ],
        }

    # 2. Monthly investment / SIP
    if _has_any(text, ["invest", "invested", "investing", "investment", "sip", "mutual fund", "portfolio", "monthly investment"]):
        sim = simulation_engine.get_simulation("monthly-investment")
        params = sim.get_defaults()
        assumptions = []

        amt = _extract_number(r"(?:₹|rs\.?|inr|\$)?\s*(\d[\d,]*(?:\.\d+)?)\s*(?:/\s*month|per\s*month|monthly|every\s*month|a\s*month)?", text)
        # Avoid accidentally picking years/percent as amount
        if amt is not None and amt >= 500:
            params["monthly_amount"] = round(_clamp(amt, 500, 50000), -2)
        else:
            assumptions.append("No clear monthly investment amount >= ₹500 detected; defaulted to ₹5,000/month.")

        yrs = _extract_number(r"(\d+)\s*(?:years?|yrs?)", text)
        if yrs is not None:
            params["years"] = int(_clamp(yrs, 1, 35))
        else:
            assumptions.append("Defaulted investment horizon to 15 years.")

        rate = _extract_number(r"(\d+(?:\.\d+)?)\s*%", text)
        if rate is not None:
            params["expected_annual_return"] = round(_clamp(rate, 0, 18), 1)
        else:
            assumptions.append("Defaulted assumed annual return to 10% and inflation to 5% (illustrative).")

        return {
            "status": "parsed",
            "mode": "demo",
            "simulation_id": sim.id,
            "simulation_title": sim.title,
            "domain": sim.category,
            "confidence_label": "Pattern matched (Demo Mode)",
            "interpretation": (
                f"Mapped your question to the Monthly Investment (SIP) model at "
                f"₹{params['monthly_amount']:,.0f}/month over {params['years']} years."
            ),
            "suggested_parameters": params,
            "required_variables": [p.to_dict() for p in sim.get_parameters()],
            "illustrative_assumptions": assumptions,
            "warnings": ["Returns are mathematical illustrations, not financial advice or market forecasts."],
        }

    # 3. Daily savings
    if _has_any(text, ["save", "saved", "saving", "savings", "piggy", "pocket money", "every day", "daily"]):
        if _has_any(text, ["plastic", "bottle", "bottles", "bag", "bags", "waste", "study", "studied", "read", "code", "coding"]):
            pass
        else:
            sim = simulation_engine.get_simulation("daily-savings")
            params = sim.get_defaults()
            assumptions = []

            amt = _extract_number(r"(?:₹|rs\.?|inr|\$)\s*(\d[\d,]*(?:\.\d+)?)", text)
            if amt is None:
                amt = _extract_number(r"sav\w*\s+(\d[\d,]*(?:\.\d+)?)", text)
            if amt is not None:
                params["daily_saving"] = round(_clamp(amt, 10, 1000), 0)
            else:
                assumptions.append("No daily amount found; defaulted to ₹100 per day.")

            yrs = _extract_number(r"(\d+)\s*(?:years?|yrs?)", text)
            if yrs is not None:
                params["years"] = int(_clamp(yrs, 1, 30))
            else:
                assumptions.append("No time horizon found; defaulted to 10 years.")

            rate = _extract_number(r"(\d+(?:\.\d+)?)\s*%", text)
            if rate is not None:
                params["annual_rate"] = round(_clamp(rate, 0, 15), 2)
            else:
                assumptions.append("Defaulted annual interest rate to 6.5% compounded monthly (illustrative).")

            if "daily compound" in text or "compounded daily" in text:
                params["compounding"] = "daily"
            elif "annual compound" in text or "compounded annually" in text or "yearly" in text:
                params["compounding"] = "annually"

            return {
                "status": "parsed",
                "mode": "demo",
                "simulation_id": sim.id,
                "simulation_title": sim.title,
                "domain": sim.category,
                "confidence_label": "Pattern matched (Demo Mode)",
                "interpretation": (
                    f"Mapped your question to the Daily Savings model: ₹{params['daily_saving']:,.0f}/day "
                    f"for {params['years']} years at {params['annual_rate']}% ({params['compounding']} compounding)."
                ),
                "suggested_parameters": params,
                "required_variables": [p.to_dict() for p in sim.get_parameters()],
                "illustrative_assumptions": assumptions,
                "warnings": ["Inflation and taxes are excluded. Adjust interest rate to test conservative scenarios."],
            }

    # 4. Study / coding / reading / practice time
    if _has_any(text, ["study", "studied", "studying", "code", "coding", "practice", "learn", "reading", "read", "hour", "hours", "minute", "minutes", "distraction", "distractions"]):
        sim = simulation_engine.get_simulation("study-time")
        params = sim.get_defaults()
        assumptions = []

        mins = _extract_number(r"(\d+(?:\.\d+)?)\s*(?:minutes?|mins?)", text)
        hrs = _extract_number(r"(\d+(?:\.\d+)?)\s*(?:hours?|hrs?)", text)
        if mins is not None:
            params["daily_minutes"] = round(_clamp(mins, 15, 240), 0)
        elif hrs is not None:
            params["daily_minutes"] = round(_clamp(hrs * 60, 15, 240), 0)
        elif "half an hour" in text or "half hour" in text:
            params["daily_minutes"] = 30
        elif "one extra hour" in text or "an hour" in text:
            params["daily_minutes"] = 60
        else:
            assumptions.append("Defaulted daily study duration to 60 minutes.")

        days = _extract_number(r"(\d+)\s*days?\s*(?:a|per)\s*week", text)
        if days is not None:
            params["days_per_week"] = int(_clamp(days, 1, 7))
        else:
            assumptions.append("Assumed 6 study days per week.")

        yrs = _extract_number(r"(\d+)\s*(?:years?|yrs?)", text)
        months = _extract_number(r"(\d+)\s*(?:months?|mos?)", text)
        wks = _extract_number(r"(\d+)\s*(?:weeks?|wks?)", text)
        if wks is not None:
            params["duration_weeks"] = int(_clamp(wks, 4, 104))
        elif months is not None:
            params["duration_weeks"] = int(_clamp(round(months * 4.33), 4, 104))
        elif yrs is not None:
            params["duration_weeks"] = int(_clamp(yrs * 52, 4, 104))
        elif "a year" in text or "one year" in text:
            params["duration_weeks"] = 52
        else:
            assumptions.append("Defaulted total duration to 52 weeks (1 year).")

        eff = _extract_number(r"(\d+(?:\.\d+)?)\s*%\s*(?:focus|efficiency)?", text)
        if eff is not None:
            params["focus_efficiency"] = round(_clamp(eff, 40, 100), 0)
        else:
            assumptions.append("Assumed 80% focus efficiency to account for breaks and context switching.")

        return {
            "status": "parsed",
            "mode": "demo",
            "simulation_id": sim.id,
            "simulation_title": sim.title,
            "domain": sim.category,
            "confidence_label": "Pattern matched (Demo Mode)",
            "interpretation": (
                f"Mapped your question to the Study-Time Accumulation model: "
                f"{params['daily_minutes']:.0f} min/day for {params['duration_weeks']} weeks."
            ),
            "suggested_parameters": params,
            "required_variables": [p.to_dict() for p in sim.get_parameters()],
            "illustrative_assumptions": assumptions,
            "warnings": ["Model tracks focused hours only; real learning outcomes depend on practice quality."],
        }

    # 5. Plastic / waste / bottles / bags
    if _has_any(text, ["plastic", "bottle", "bottles", "bag", "bags", "waste", "packaging", "single-use", "recycle", "recycling"]):
        sim = simulation_engine.get_simulation("plastic-reduction")
        params = sim.get_defaults()
        assumptions = []

        pct = _extract_number(r"(\d+(?:\.\d+)?)\s*%", text)
        if pct is not None:
            params["reduction_pct"] = round(_clamp(pct, 0, 95), 0)
        else:
            assumptions.append("No reduction percentage found; defaulted to 50% reduction.")

        hh = _extract_number(r"(\d+)\s*(?:households?|homes?|families?)", text)
        if hh is not None:
            params["household_count"] = int(_clamp(hh, 1, 500))
        else:
            assumptions.append("Defaulted to 1 household (adjustable up to 500).")

        yrs = _extract_number(r"(\d+)\s*(?:years?|yrs?)", text)
        if yrs is not None:
            params["years"] = int(_clamp(yrs, 1, 20))
        else:
            assumptions.append("Defaulted time horizon to 5 years.")

        assumptions.append("Default weekly baseline: 10 bottles (25 g), 14 bags (6 g), 12 packaging items (15 g).")
        return {
            "status": "parsed",
            "mode": "demo",
            "simulation_id": sim.id,
            "simulation_title": sim.title,
            "domain": sim.category,
            "confidence_label": "Pattern matched (Demo Mode)",
            "interpretation": (
                f"Mapped your question to the Plastic Waste Reduction model with a "
                f"{params['reduction_pct']:.0f}% reduction across {params['household_count']} household(s)."
            ),
            "suggested_parameters": params,
            "required_variables": [p.to_dict() for p in sim.get_parameters()],
            "illustrative_assumptions": assumptions,
            "warnings": ["Item weights and CO₂e conversion factor (2.5 kg CO₂e/kg) are illustrative midpoints."],
        }

    # 6. Business / product price / demand / profit / revenue
    if _has_any(text, ["price", "pricing", "demand", "business", "product", "profit", "revenue", "margin", "cost", "costs", "customers"]):
        sim = simulation_engine.get_simulation("product-pricing")
        params = sim.get_defaults()
        assumptions = []

        # Prefer target price after "to ₹X"
        to_price = _extract_number(r"to\s+(?:₹|rs\.?|inr|\$)?\s*(\d[\d,]*(?:\.\d+)?)", text)
        any_price = _extract_number(r"(?:₹|rs\.?|inr|\$)\s*(\d[\d,]*(?:\.\d+)?)", text)
        chosen_price = to_price if to_price is not None else any_price
        if chosen_price is not None:
            params["unit_price"] = round(_clamp(chosen_price, 150, 2000), 0)
        elif "increase" in text or "raise" in text or "hike" in text:
            pct = _extract_number(r"(\d+(?:\.\d+)?)\s*%", text)
            if pct is not None:
                params["unit_price"] = round(_clamp(500 * (1 + pct / 100), 150, 2000), 0)
                assumptions.append(f"Applied +{pct:.0f}% to the ₹500 reference baseline price.")
        elif "decrease" in text or "cut" in text or "discount" in text or "lower" in text:
            pct = _extract_number(r"(\d+(?:\.\d+)?)\s*%", text)
            if pct is not None:
                params["unit_price"] = round(_clamp(500 * (1 - pct / 100), 150, 2000), 0)
                assumptions.append(f"Applied −{pct:.0f}% to the ₹500 reference baseline price.")
        else:
            assumptions.append("No explicit price detected; defaulted to ₹500 baseline price.")

        assumptions.append("Used illustrative elasticity ε = −1.2, variable cost ₹250/unit, and fixed cost ₹1,20,000/mo.")
        return {
            "status": "parsed",
            "mode": "demo",
            "simulation_id": sim.id,
            "simulation_title": sim.title,
            "domain": sim.category,
            "confidence_label": "Pattern matched (Demo Mode)",
            "interpretation": (
                f"Mapped your question to the Pricing & Demand model at ₹{params['unit_price']:,.0f} per unit."
            ),
            "suggested_parameters": params,
            "required_variables": [p.to_dict() for p in sim.get_parameters()],
            "illustrative_assumptions": assumptions,
            "warnings": ["Adjust price elasticity and unit costs to match your actual business data before running."],
        }

    # Unsupported scenario — honest refusal, zero invented models or numbers
    supported = [
        {"id": s["id"], "title": s["short_title"], "category": s["category"]}
        for s in simulation_engine.list_simulations()
    ]
    return {
        "status": "unsupported",
        "mode": "demo",
        "simulation_id": None,
        "simulation_title": None,
        "domain": None,
        "confidence_label": "Unsupported by current models",
        "interpretation": (
            "WHAT IF? does not currently have a verified deterministic simulation model for this question. "
            "Rather than inventing numbers or guessing assumptions, we flag this limitation transparently."
        ),
        "suggested_parameters": {},
        "required_variables": [],
        "illustrative_assumptions": [],
        "warnings": [
            "Only scenarios backed by explicit mathematical models in the backend can be simulated."
        ],
        "supported_models": supported,
    }


async def _call_live_ai_provider(prompt: str) -> dict[str, Any] | None:
    """Optional external LLM adapter (OpenAI or Gemini) returning STRICT JSON parameter config only."""
    settings = get_settings()
    if not settings.is_live_ai_enabled:
        return None

    catalog = [
        {
            "id": s["id"],
            "title": s["title"],
            "category": s["category"],
            "parameters": [
                {"key": p["key"], "min": p["min"], "max": p["max"], "default": p["default"], "unit": p["unit"]}
                for p in s["parameters"]
            ],
        }
        for s in simulation_engine.list_simulations()
    ]

    system_prompt = (
        "You are a parameter-extraction assistant for WHAT IF?. "
        "Your ONLY job is to map the user's hypothetical question to one of the supported simulation models "
        "and propose validated numeric parameters. NEVER calculate outcomes or invent results. "
        "If no model fits, set status='unsupported'. Return STRICT JSON only with keys: "
        "status ('parsed'|'unsupported'), simulation_id (string|null), interpretation (string), "
        "suggested_parameters (object), illustrative_assumptions (array of strings), warnings (array of strings). "
        f"Supported catalog: {json.dumps(catalog)}"
    )

    try:
        async with httpx.AsyncClient(timeout=15.0) as client:
            if settings.ai_provider == "openai":
                model = settings.ai_model or "gpt-4o-mini"
                resp = await client.post(
                    "https://api.openai.com/v1/chat/completions",
                    headers={"Authorization": f"Bearer {settings.ai_api_key}"},
                    json={
                        "model": model,
                        "response_format": {"type": "json_object"},
                        "messages": [
                            {"role": "system", "content": system_prompt},
                            {"role": "user", "content": prompt},
                        ],
                    },
                )
                resp.raise_for_status()
                raw_text = resp.json()["choices"][0]["message"]["content"]
            elif settings.ai_provider == "gemini":
                model = settings.ai_model or "gemini-2.0-flash"
                resp = await client.post(
                    f"https://generativelanguage.googleapis.com/v1beta/models/{model}:generateContent",
                    params={"key": settings.ai_api_key},
                    json={
                        "contents": [{"parts": [{"text": f"{system_prompt}\n\nUser question: {prompt}"}]}],
                        "generationConfig": {"responseMimeType": "application/json"},
                    },
                )
                resp.raise_for_status()
                raw_text = resp.json()["candidates"][0]["content"]["parts"][0]["text"]
            else:
                return None

        parsed = json.loads(raw_text)
        if parsed.get("status") == "parsed" and parsed.get("simulation_id"):
            sim = simulation_engine.get_simulation(parsed["simulation_id"])
            validated = sim.validate_inputs(parsed.get("suggested_parameters", {}))
            return {
                "status": "parsed",
                "mode": "live_ai",
                "simulation_id": sim.id,
                "simulation_title": sim.title,
                "domain": sim.category,
                "confidence_label": f"Parsed via {settings.ai_provider.upper()}",
                "interpretation": parsed.get("interpretation", "Matched your question to a supported model."),
                "suggested_parameters": validated,
                "required_variables": [p.to_dict() for p in sim.get_parameters()],
                "illustrative_assumptions": parsed.get("illustrative_assumptions", []),
                "warnings": parsed.get("warnings", []),
            }
        return {
            "status": "unsupported",
            "mode": "live_ai",
            "simulation_id": None,
            "simulation_title": None,
            "domain": None,
            "confidence_label": "Unsupported by current models",
            "interpretation": parsed.get("interpretation", "This scenario is outside our supported simulation models."),
            "suggested_parameters": {},
            "required_variables": [],
            "illustrative_assumptions": [],
            "warnings": parsed.get("warnings", []),
            "supported_models": [
                {"id": s["id"], "title": s["short_title"], "category": s["category"]}
                for s in simulation_engine.list_simulations()
            ],
        }
    except Exception:
        # Fail safely back to transparent demo parser so the product never breaks
        return None


def _enrich_intelligence(result: dict[str, Any], prompt: str) -> dict[str, Any]:
    """Attach missing-variable prompts, hidden-consequence suggestions, and follow-up experiments."""
    if result.get("status") != "parsed":
        return result

    sim_id = result.get("simulation_id")
    text = prompt.lower()
    missing: list[dict[str, str]] = []

    if sim_id == "daily-savings":
        if not re.search(r"(?:₹|rs\.?|inr|\$)\s*\d|\bsav\w*\s+\d", text):
            missing.append({"key": "daily_saving", "question": "How much do you plan to save each day (₹)?"})
        if not re.search(r"\d+\s*(?:years?|yrs?)", text):
            missing.append({"key": "years", "question": "Over how many years do you want to save?"})
        if not re.search(r"\d+(?:\.\d+)?\s*%", text):
            missing.append({"key": "annual_rate", "question": "What annual interest rate (%) should we assume?"})
        hidden = ["Inflation reduces future purchasing power", "Taxes on interest earnings", "Opportunity cost vs diversified investing"]
        follow_ups = [
            {"label": "Reverse: save ₹1,00,000 in 2 years", "to": "/simulations/daily-savings?tab=reverse"},
            {"label": "Compare Optimistic vs Pessimistic timelines", "to": "/simulations/daily-savings?tab=timelines"},
            {"label": "Explore rate uncertainty (Monte Carlo)", "to": "/simulations/daily-savings?tab=uncertainty"},
        ]
    elif sim_id == "monthly-investment":
        if not re.search(r"\d[\d,]*\s*(?:per\s*month|monthly|/|a\s*month)?", text):
            missing.append({"key": "monthly_amount", "question": "What fixed amount (₹/month) will you invest?"})
        if not re.search(r"\d+\s*(?:years?|yrs?)", text):
            missing.append({"key": "years", "question": "What is your investment horizon in years?"})
        hidden = ["Sequence-of-returns volatility risk", "Fund expense ratios and exit loads", "Annual step-up potential as income grows"]
        follow_ups = [
            {"label": "Compare 3 SIP amounts side by side", "to": "/compare?sim=monthly-investment"},
            {"label": "Run return uncertainty Explorer", "to": "/simulations/monthly-investment?tab=uncertainty"},
        ]
    elif sim_id == "study-time":
        if not re.search(r"\d+\s*(?:minutes?|mins?|hours?|hrs?)|half\s+(?:an\s+)?hour|one\s+extra\s+hour", text):
            missing.append({"key": "daily_minutes", "question": "How many extra minutes per day will you study?"})
        if not re.search(r"\d+\s*(?:weeks?|wks?|months?|mos?|years?|yrs?)|a\s+year", text):
            missing.append({"key": "duration_weeks", "question": "For how many weeks or months will you keep this habit?"})
        hidden = ["Sleep debt and cognitive fatigue on long blocks", "Active recall vs passive re-reading efficiency", "Missed days from exams or illness"]
        follow_ups = [
            {"label": "Open Study Habit Cascade graph", "to": "/lab?tab=butterfly&chain=study-habit-ripple"},
            {"label": "Work backward from a target hour goal", "to": "/simulations/study-time?tab=reverse"},
        ]
    elif sim_id == "plastic-reduction":
        if not re.search(r"\d+(?:\.\d+)?\s*%", text):
            missing.append({"key": "reduction_pct", "question": "What percentage reduction in single-use plastic are you targeting?"})
        if not re.search(r"\d+\s*(?:households?|homes?|families?|college|school|community)", text):
            missing.append({"key": "household_count", "question": "How many households are included in this scenario?"})
        hidden = ["Upfront manufacturing footprint of reusable alternatives", "Local recycling capture rates", "Municipal collection load reduction"]
        follow_ups = [
            {"label": "View Plastic Reduction Domino Map", "to": "/lab?tab=butterfly&chain=plastic-policy-ripple"},
            {"label": "Try Civic Budget Decision Arena", "to": "/arena"},
        ]
    elif sim_id == "public-transport":
        if not re.search(r"\d+(?:\.\d+)?\s*%", text):
            missing.append({"key": "shift_to_transit_pct", "question": "What percentage of car commuters shift to public transit?"})
        if not re.search(r"\d+\s*(?:k|thousand)\s*(?:commuter|people|resident)", text):
            missing.append({"key": "city_commuters_k", "question": "How many daily commuters are in your target city corridor?"})
        hidden = ["Induced road demand filling freed lanes", "Fleet spare capacity and peak crowding", "Last-mile walking/cycling connectivity"]
        follow_ups = [
            {"label": "Explore Petrol Price Ripple Effect", "to": "/lab?tab=butterfly&chain=petrol-price-ripple"},
            {"label": "Allocate ₹10L civic transit budget", "to": "/arena"},
        ]
    else:  # product-pricing
        if not re.search(r"(?:₹|rs\.?|inr|\$)\s*\d|\d+\s*%", text):
            missing.append({"key": "unit_price", "question": "What new selling price (₹/unit) do you want to test?"})
        hidden = ["Competitor retaliation and price wars", "Bulk supplier discounts at higher volume", "Customer brand perception shifts"]
        follow_ups = [
            {"label": "Test price elasticity uncertainty", "to": "/simulations/product-pricing?tab=uncertainty"},
            {"label": "Compare 3 price points side by side", "to": "/compare?sim=product-pricing"},
        ]

    result["missing_variables"] = missing
    result["hidden_consequences"] = hidden
    result["follow_up_experiments"] = follow_ups
    return result


async def parse_natural_language_scenario(prompt: str) -> dict[str, Any]:
    live_result = await _call_live_ai_provider(prompt)
    parsed = live_result if live_result is not None else _demo_parse(prompt)
    return _enrich_intelligence(parsed, prompt)
