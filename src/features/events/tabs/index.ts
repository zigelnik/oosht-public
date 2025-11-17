/**
 * Event Tabs Barrel File
 * 
 * This file re-exports all tab components from a single entry point,
 * making it easier to import the tab components elsewhere in the application.
 * Using a barrel file pattern simplifies imports and allows for better
 * organization of related components.
 */

export { default as GeneralTab } from './General';
export { default as AppearanceTab } from './Appearance';
export { default as PlaceholderTab } from './Placeholder';
export { default as VendorTab } from './Vendor';
export { default as ModerateTab } from './Moderate';
export { default as GalleryTab } from './Gallery';
export { default as MessagesTab } from './Messages';
export { default as TabsContainer } from './TabsContainer';

