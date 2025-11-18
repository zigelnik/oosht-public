/**
 * Tabs Container Component
 * 
 * This component provides the tab navigation UI for the event details page.
 * It renders a set of tabs and handles the visual indication of which tab
 * is currently active. Tab switching logic is handled by the parent component
 * through the activeTab and setActiveTab props, keeping this component focused
 * solely on the presentation concerns.
 */

import React from 'react';
import { styles } from '../styles';
import { TabType } from '../types';
import tabStyles from '@/styles/EventSettings.module.css';

interface TabsContainerProps {
  activeTab: TabType;
  setActiveTab: (tab: TabType) => void;
}

const TabsContainer: React.FC<TabsContainerProps> = ({ activeTab, setActiveTab }) => {
  const getTabStyle = (tab: TabType) => {
    return tab === activeTab
      ? { ...styles.tab, ...styles.activeTab }
      : styles.tab;
  };

  return (
    <div className={tabStyles.tabsContainerMobile} style={styles.tabsContainer}>
      <div 
        style={getTabStyle('general')}
        onClick={() => setActiveTab('general')}
      >
        הגדרות כלליות
      </div>
      <div 
        style={getTabStyle('appearance')}
        onClick={() => setActiveTab('appearance')}
      >
        נראות
      </div>
      <div 
        style={getTabStyle('moderation')}
        onClick={() => setActiveTab('moderation')}
      >
        אבטחה
      </div>
      <div 
        style={getTabStyle('gallery')}
        onClick={() => setActiveTab('gallery')}
      >
        גלריה
      </div>
      {/* <div 
        style={getTabStyle('messages')}
        onClick={() => setActiveTab('messages')}
      >
        הודעות
      </div> */}
      <div 
        style={getTabStyle('collaborators')}
        onClick={() => setActiveTab('collaborators')}
      >
        כניסת ספקים
      </div>
    </div>
  );
};

export default TabsContainer; 