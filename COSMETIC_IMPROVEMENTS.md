# Cosmetic Improvements & Structure Recommendations

## ✅ Completed Changes

### 1. VendorNav Moved to Auth Feature
- ✅ Moved `src/components/vendor/VendorNav.tsx` → `src/features/auth/vendor/VendorNav.tsx`
- ✅ Created barrel export at `src/features/auth/vendor/index.ts`
- ✅ Updated imports in `src/pages/vendor/index.tsx` and `src/pages/vendor/[eventId].tsx`
- ✅ Deleted old `src/components/vendor/` directory

### 2. NSFW Worker Cleanup
- ✅ Deleted unused `public/workers/nsfw-worker.js` (not referenced anywhere)
- ✅ Cleaned up `src/utils/nsfwWorker.ts` - removed unused worker code
- ✅ Updated documentation to reflect main-thread detection only

### 3. API Routes Structure
**Important Note**: In Next.js Pages Router, API routes MUST remain in `pages/api/` directory. They cannot be moved to `src/api/` because Next.js uses file-system routing.

**Current Structure** (Correct):
```
src/pages/api/
├── galleries/
├── images/
├── posts/
├── r2/
└── vendor/
```

**Recommendation**: Keep API routes in `pages/api/` but consider:
- Extracting shared business logic to `src/api/services/` or `src/api/utils/`
- Creating API route handlers that import from `src/api/` for reusable logic
- Grouping related API routes better (already well-organized)

## 🎨 Suggested Cosmetic Improvements

### 1. File Organization

#### A. Move LoadingState to UI Feature
```
src/components/LoadingState.tsx → src/features/ui/components/LoadingState.tsx
```
**Reason**: Consistent with other UI components like LoadingBar

#### B. Organize Utils by Domain
```
src/utils/
├── auth/          # authUtils.ts
├── events/        # eventMemberships.ts, deleteEventImages.ts
├── media/         # multipartUpload.ts, uploadQueue.ts
├── moderation/    # nsfwCheck.ts, nsfwWorker.ts, profanityFilter.ts
├── retry.ts
└── googleSignIn.ts
```

#### C. Create Shared Types Directory
```
src/types/
├── database.ts (already exists)
├── api.ts       # API request/response types
└── common.ts    # Shared interfaces
```

### 2. Component Organization

#### A. Move Remaining Components to Features
- `src/components/LoadingState.tsx` → `src/features/ui/components/`
- Consider if any other components in `src/components/` should be moved to features

#### B. Create Feature-Specific Utils
```
src/features/
├── live-feed/
│   └── utils.ts (already exists)
├── events/
│   └── utils.ts (create for event-specific utilities)
└── albums/
    └── utils.ts (create for album-specific utilities)
```

### 3. Import Path Consistency

#### A. Use Barrel Exports Consistently
- ✅ Already done for features (good!)
- Consider adding barrel exports for utils:
  ```
  src/utils/index.ts
  ```

#### B. Standardize Import Patterns
- Use `@/features/...` for feature imports
- Use `@/utils/...` for utility imports
- Use `@/lib/...` for library/config imports
- Use `@/hooks/...` for hooks
- Use `@/layouts/...` for layouts

### 4. Code Quality Improvements

#### A. Type Safety
- Create shared API types in `src/types/api.ts`
- Extract common interfaces from API routes
- Use consistent error response types

#### B. Error Handling
- Create centralized error handling utilities
- Standardize error response formats across API routes
- Add error boundary components

#### C. Constants Organization
```
src/constants/
├── api.ts        # API endpoints, status codes
├── events.ts     # Event types, statuses
└── ui.ts         # UI constants (colors, sizes, etc.)
```

### 5. Documentation

#### A. Add README Files
- `src/features/README.md` - Feature structure guide
- `src/api/README.md` - API documentation (if created)
- `src/utils/README.md` - Utility functions documentation

#### B. JSDoc Comments
- Add JSDoc to all exported functions
- Document complex utilities
- Add examples where helpful

### 6. Testing Structure (Future)
```
src/
├── __tests__/
│   ├── features/
│   ├── utils/
│   └── components/
└── __mocks__/
```

### 7. Asset Organization (Already Good!)
```
public/assets/
├── icons/
│   ├── logos/
│   └── live-feed/
├── illustrations/
│   ├── events/
│   └── onboarding/
├── backgrounds/
└── themes/
```
✅ Well organized!

## 📋 Priority Recommendations

### High Priority
1. ✅ Move VendorNav to auth feature (DONE)
2. ✅ Clean up NSFW worker files (DONE)
3. Move LoadingState to `src/features/ui/components/`
4. Create `src/utils/index.ts` barrel export
5. Organize utils by domain (auth, events, media, moderation)

### Medium Priority
6. Create `src/types/api.ts` for shared API types
7. Extract shared API logic to `src/api/services/`
8. Add JSDoc comments to exported functions
9. Create `src/constants/` directory

### Low Priority
10. Add feature README files
11. Create testing structure
12. Standardize error handling patterns

## 🎯 Next Steps

1. Move LoadingState to UI feature
2. Create utils barrel export
3. Organize utils by domain
4. Create API types file
5. Add documentation

