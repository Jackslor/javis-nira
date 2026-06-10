# Product Requirements Document
## Javis / Nira — SaaS Marketplace Platform
**Version:** 1.0 — MVP
**Status:** Draft
**Author:** Senior Product Manager
**Last Updated:** May 2026

---

## Table of Contents

1. [Executive Summary](#1-executive-summary)
2. [Problem Statement](#2-problem-statement)
3. [User Types & Needs](#3-user-types--needs)
4. [MVP Feature Scope](#4-mvp-feature-scope)
5. [User Stories](#5-user-stories)
6. [Out of Scope for MVP](#6-out-of-scope-for-mvp)
7. [Success Metrics](#7-success-metrics)
8. [Assumptions & Risks](#8-assumptions--risks)

---

## 1. Executive Summary

Javis/Nira is a three-sided SaaS marketplace that connects **Brands**, **Creators**, and **End Users** in a single platform. Brands run campaigns, Creators join them and earn rewards, and End Users discover deals and membership benefits generated through those campaigns.

The MVP goal is to validate the three-sided marketplace loop with a minimal but functional product — enough to onboard first users from each segment, run at least one end-to-end campaign, and prove that value flows between all three parties.

---

## 2. Problem Statement

### For Brands
Running creator campaigns today is fragmented and manual. Brands use spreadsheets to track outreach, rely on personal networks to find creators, and have no standardised way to distribute rewards or measure campaign ROI. The process is slow, opaque, and hard to scale.

### For Creators
Creators struggle to discover legitimate brand campaigns relevant to their audience. Deal terms are often unclear upfront, payment is inconsistent, and there is no centralised place to manage their partnerships and track earnings.

### For End Users
Consumers see promotions across social platforms with no easy way to verify deals, claim offers, or benefit from loyalty programmes tied to the creators they follow. The experience is scattered and trust is low.

### The Core Gap
No single platform exists that closes the loop across all three parties — from campaign creation (Brand) → campaign participation (Creator) → deal discovery and reward redemption (End User). Javis/Nira is built to own that loop.

---

## 3. User Types & Needs

### 3.1 Brands
**Who they are:** Marketing teams, e-commerce businesses, and growth-focused companies wanting to run creator-driven campaigns at scale.

**What they need:**
- A simple way to create and publish campaigns with clear briefs, budgets, and reward structures
- A searchable pool of vetted creators to invite or accept applications from
- Basic campaign tracking — who joined, what content was submitted, reward status
- Confidence that their budget is being allocated fairly and transparently

**Core pain points solved by MVP:**
- Replace spreadsheet-based creator tracking
- Centralise campaign management in one place
- Reduce time-to-launch for a new creator campaign

---

### 3.2 Creators
**Who they are:** Influencers, content creators, micro-creators, and community builders looking to monetise their audience through brand partnerships.

**What they need:**
- A discoverable profile that showcases their audience and content style
- A feed of relevant campaigns they can browse and apply to
- Clear visibility into campaign terms, deliverables, and reward amounts before committing
- A dashboard to track their active campaigns and pending/paid rewards

**Core pain points solved by MVP:**
- Eliminate the need to cold-pitch brands directly
- Get paid reliably with transparent reward tracking
- Manage all partnerships in one place

---

### 3.3 End Users
**Who they are:** Everyday consumers who follow creators and want to benefit from the deals, discounts, and offers those creators unlock.

**What they need:**
- A simple way to discover active deals and offers from brands they care about
- Clear instructions on how to claim a deal (via creator link, promo code, or membership)
- A lightweight membership/rewards layer that incentivises engagement

**Core pain points solved by MVP:**
- Find verified, creator-endorsed deals in one place rather than hunting across social platforms
- Understand exactly how to claim an offer
- Feel rewarded for engaging with the platform

---

## 4. MVP Feature Scope

The MVP focuses exclusively on the features needed to complete one full campaign cycle end-to-end. Every feature below is necessary; nothing is included for future state.

---

### 4.1 Authentication & Onboarding

| Feature | Description |
|---|---|
| Sign up / Login | Email + password for all three user types. Social login (Google) is a stretch goal. |
| Role selection | Users choose their type (Brand / Creator / End User) at sign-up. This determines their dashboard. |
| Basic profile setup | Each role completes a minimal profile: Brands (company name, industry, website); Creators (name, bio, content category, social handles); End Users (name, location optional). |

---

### 4.2 Brand Dashboard — Campaign Management

| Feature | Description |
|---|---|
| Create a Campaign | Brands fill a campaign brief: name, description, objective, content type required, reward type (cash / product / voucher), reward amount, start/end dates, and max number of creators. |
| Publish / Unpublish | Brands can toggle campaign visibility. Draft state available before publishing. |
| View Applications | Brands see a list of Creators who have applied, with basic profile info. Accept or reject per creator. |
| Campaign Status View | Simple status board: Draft → Active → Completed. Shows # of creators accepted, # of submissions received. |
| Reward Management | Mark rewards as "Pending", "Approved", or "Paid" per creator. No payment processing in MVP — status is manual. |

---

### 4.3 Creator Dashboard — Campaign Discovery & Participation

| Feature | Description |
|---|---|
| Campaign Feed | Paginated list of all active campaigns. Filter by content category and reward type. |
| Campaign Detail Page | Full brief, brand info, reward amount, deadline, and number of spots remaining. |
| Apply to Campaign | One-click application with optional short pitch (text, max 300 chars). |
| My Campaigns | View all campaigns the creator has applied to, been accepted into, or completed. Shows reward status per campaign. |
| Submission Upload | After being accepted, creator can submit a link (social post URL) or upload a file as their campaign deliverable. |
| Earnings Tracker | Simple summary: total earned (approved + paid), pending approval. No payout processing in MVP. |

---

### 4.4 End User — Deal Discovery

| Feature | Description |
|---|---|
| Deals Feed | Browse active brand deals surfaced from published campaigns. Shows brand name, deal description, how to claim (promo code or link), and expiry. |
| Deal Detail Page | Full deal information, creator who is promoting it (if linked), and a clear CTA to claim. |
| Save a Deal | Bookmark deals to a personal saved list. |
| Basic Membership Points | End Users earn points for actions: signing up (50 pts), saving a deal (10 pts), visiting a deal page (5 pts). Points displayed on profile. No redemption mechanic in MVP — just accumulation to drive engagement. |

---

### 4.5 Core Platform

| Feature | Description |
|---|---|
| Notifications (in-app) | Brands notified when a creator applies. Creators notified when accepted/rejected. End Users notified when a saved deal is expiring soon. |
| Admin Panel (internal) | Lightweight internal tool for the Javis/Nira team to view all users, campaigns, and manually moderate content. Not user-facing. |
| Basic Search | Brands can search/filter the creator pool by category. End Users can search the deals feed by keyword. |

---

## 5. User Stories

### 5.1 Brand User Stories

**Account & Setup**
- As a Brand, I want to sign up and create a company profile so that Creators and the platform can understand who I am.
- As a Brand, I want to save a campaign as a draft so that I can finish it later before publishing.

**Campaign Management**
- As a Brand, I want to create a campaign with a clear brief and reward details so that Creators know exactly what is expected and what they will earn.
- As a Brand, I want to publish my campaign so that Creators can discover and apply to it.
- As a Brand, I want to review applications from Creators and accept or reject them so that I can control who represents my brand.
- As a Brand, I want to see submitted deliverables from accepted Creators so that I can verify the work before approving the reward.
- As a Brand, I want to mark a Creator's reward as approved or paid so that I can track my campaign spend and obligations.
- As a Brand, I want to close a campaign when the goal is met so that I stop receiving new applications.

---

### 5.2 Creator User Stories

**Account & Setup**
- As a Creator, I want to build a profile with my content category and social handles so that Brands can evaluate my fit for their campaigns.

**Campaign Participation**
- As a Creator, I want to browse a feed of active campaigns so that I can find opportunities relevant to my audience.
- As a Creator, I want to filter campaigns by content type and reward so that I only see campaigns that match my interests and earning goals.
- As a Creator, I want to read the full campaign brief before applying so that I understand exactly what is required.
- As a Creator, I want to apply to a campaign with a short pitch so that I can stand out from other applicants.
- As a Creator, I want to be notified when my application is accepted or rejected so that I know whether to move forward.
- As a Creator, I want to submit my campaign deliverable (link or file) so that the Brand can review and approve my work.
- As a Creator, I want to see my earnings status (pending / approved / paid) so that I know when to expect my reward.

---

### 5.3 End User User Stories

**Discovery**
- As an End User, I want to browse a feed of active deals so that I can find discounts and offers relevant to me.
- As an End User, I want to search for deals by keyword or brand so that I can quickly find something specific.
- As an End User, I want to view a deal's full details, including how to claim it, so that I can take advantage of it without confusion.

**Engagement**
- As an End User, I want to save deals I am interested in so that I can easily find them later.
- As an End User, I want to receive a notification when a saved deal is about to expire so that I do not miss out.
- As an End User, I want to earn points for engaging with the platform so that I feel rewarded for my activity.
- As an End User, I want to see my total points balance on my profile so that I can track my membership status.

---

## 6. Out of Scope for MVP

The following features are explicitly excluded from the MVP. They are valid future features but will not be built for launch.

| Feature | Reason Excluded |
|---|---|
| In-platform payments / payout processing | Significant compliance and integration overhead. MVP uses manual reward tracking. |
| AI-powered creator-brand matching | Requires data volume we will not have at launch. |
| Analytics & reporting dashboards | Too early — need campaign data first. |
| Mobile app (iOS / Android) | Web-first is sufficient for MVP validation. |
| Multi-language / localisation | Single language (English) for MVP. |
| Agency / team accounts for Brands | Single user per Brand account for MVP. |
| Creator portfolio / media kit builder | Nice-to-have; not required to complete a campaign. |
| Points redemption for End Users | Points accumulation only in MVP. Redemption requires reward inventory setup. |
| Social login (Google / Facebook) | Email authentication is sufficient for launch. |
| Affiliate / referral tracking | Post-MVP growth mechanic. |
| Subscription / pricing tiers | Free access for all MVP users. Monetisation to follow. |
| Public API / integrations | Not needed for MVP. |
| Reviews & ratings (Brand ↔ Creator) | Build after sufficient transaction volume. |
| Content moderation (automated) | Manual admin moderation only in MVP. |

---

## 7. Success Metrics

MVP success is measured across three horizons: **activation**, **engagement**, and **marketplace health**.

### 7.1 Activation (First 60 Days)

| Metric | Target |
|---|---|
| Total registered users | 200+ across all three types |
| Brands who publish at least 1 campaign | 10 |
| Creators who apply to at least 1 campaign | 50 |
| End Users who visit the Deals Feed | 100 |
| Completed end-to-end campaigns (published → submitted → reward approved) | 3 |

---

### 7.2 Engagement (60–120 Days)

| Metric | Target |
|---|---|
| Creator application rate (applications per campaign) | ≥ 5 per campaign |
| Brand campaign acceptance rate (accepted / applied) | ≥ 40% |
| Creator submission rate (submissions / accepted creators) | ≥ 70% |
| End User deal save rate (saves per active user / week) | ≥ 2 |
| Week-2 retention (users returning after sign-up week) | ≥ 30% |

---

### 7.3 Marketplace Health

| Metric | Signal |
|---|---|
| Time-to-first-application (campaign published → first creator applies) | < 48 hours |
| Time-to-acceptance (application submitted → Brand responds) | < 5 days |
| Reward approval rate (approved / submitted deliverables) | ≥ 80% |
| Drop-off point in creator onboarding funnel | Identifies biggest friction point |
| Support tickets / complaints per campaign | Baseline for quality bar |

---

### 7.4 Qualitative Signals

In addition to quantitative metrics, the team will run brief user interviews (minimum 3 per user type) after the first 30 days to capture:

- Did the platform solve the core problem you came for?
- What was most confusing or frustrating?
- Would you invite another Brand / Creator / friend to the platform?

A net promoter score (NPS) survey will be sent at day 30 to all active users. Target NPS ≥ 30 for MVP.

---

## 8. Assumptions & Risks

| Assumption / Risk | Mitigation |
|---|---|
| Brands will accept manual reward tracking at MVP | Validate early. If not, fast-follow with a simple payment integration (Stripe). |
| Creators will engage without guaranteed payment processing | Communicate clearly that rewards are Brand-managed. Set expectations upfront in the product. |
| End Users will engage with a points system that offers no redemption yet | Frame points as "membership status" not currency. Monitor drop-off — may need to accelerate redemption. |
| A three-sided marketplace is hard to bootstrap (cold start problem) | Launch with 2–3 committed Brand partners who seed early campaigns before opening the platform to Creators. |
| Moderation overhead will be manageable manually | Admin panel in MVP. Monitor volume closely — automated moderation may be needed faster than planned. |

---

*This PRD is a living document. Changes should be tracked with a version number and date. Any feature additions to the MVP scope require sign-off from the Product Lead.*

---

**Document Owner:** Product — Javis/Nira
**Next Review Date:** 30 days post-launch
