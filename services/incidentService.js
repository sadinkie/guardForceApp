import AsyncStorage from '@react-native-async-storage/async-storage';

const INCIDENT_STORAGE_KEY = 'incidentReports';

const generateIncidentId = () => `incident-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`;

const parseStoredIncidents = (raw) => {
  if (!raw) {
    return [];
  }

  try {
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch (error) {
    console.error('[IncidentService] Failed to parse incidents:', error);
    return [];
  }
};

/**
 * Save a single incident report locally (newest first).
 * Gracefully handles missing storage by initializing an empty list.
 */
export const saveIncident = async (report) => {
  if (!report || !report.type) {
    console.warn('[IncidentService] Incident type is required.');
    return null;
  }

  const sanitizedReport = {
    id: report.id || generateIncidentId(),
    type: report.type,
    description: (report.description || '').trim(),
    timestamp: report.timestamp || new Date().toISOString(),
    location: report.location || null,
    photoUri: report.photoUri || null,
  };

  try {
    const stored = await AsyncStorage.getItem(INCIDENT_STORAGE_KEY);
    const incidents = parseStoredIncidents(stored);
    const updatedIncidents = [sanitizedReport, ...incidents];
    await AsyncStorage.setItem(INCIDENT_STORAGE_KEY, JSON.stringify(updatedIncidents));
    return sanitizedReport;
  } catch (error) {
    console.error('[IncidentService] Failed to save incident:', error);
    return null;
  }
};

export const getIncidents = async () => {
  try {
    const stored = await AsyncStorage.getItem(INCIDENT_STORAGE_KEY);
    return parseStoredIncidents(stored);
  } catch (error) {
    console.error('[IncidentService] Failed to load incidents:', error);
    return [];
  }
};

export const clearIncidents = async () => {
  try {
    await AsyncStorage.setItem(INCIDENT_STORAGE_KEY, JSON.stringify([]));
    return true;
  } catch (error) {
    console.error('[IncidentService] Failed to clear incidents:', error);
    return false;
  }
};
