/**
 * Events Components Barrel File
 * 
 * This file serves as the main export point for all event-related components.
 * It re-exports components from their individual files, allowing consumers
 * to import from a single entry point. This pattern simplifies imports and
 * creates a cleaner public API for the events module.
 */

export { default as CreateEventButton } from './CreateEventButton';
export { default as EventModal } from './EventModal';
export { default as TabsContainer } from './TabsContainer';
export { default as LiveFeedSection } from './LiveFeedSection';
export * from './tabs';
export * from './types'; 