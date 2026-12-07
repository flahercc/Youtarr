import React, { useCallback } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  CardHeader,
  Grid,
  Typography,
} from '../ui';
import ManualDownload from './ManualDownload/ManualDownload';
import { DownloadSettings } from './ManualDownload/types';
import ErrorBoundary from '../ErrorBoundary';
import { useConfig } from '../../hooks/useConfig';
import { useTriggerDownloads } from '../../hooks/useTriggerDownloads';

const API_KEYS_SETTINGS_PATH = '/settings/api-keys';

interface DownloadNewProps {
  videoUrls: string;
  setVideoUrls: React.Dispatch<React.SetStateAction<string>>;
  token: string | null;
  fetchRunningJobs: () => void;
  downloadInitiatedRef: React.MutableRefObject<boolean>;
}

const DownloadNew: React.FC<DownloadNewProps> = ({
  videoUrls,
  setVideoUrls,
  token,
  fetchRunningJobs,
  downloadInitiatedRef,
}) => {
  const navigate = useNavigate();
  // ManualDownload guards its own double submit, but a tab switch remounts it
  // while a request is still out; a batch submitted then must still be sent.
  const { triggerDownloads } = useTriggerDownloads(token, { allowOverlap: true });

  // Use config hook to get default resolution
  const { config } = useConfig(token);
  const defaultResolution = config.preferredResolution || '1080';

  const handleManualDownload = useCallback(async (
    urls: string[],
    settings?: DownloadSettings | null,
    videoChannelMap?: Record<string, string>
  ) => {
    const strippedUrls = urls.map((url) =>
      url.includes('&') ? url.substring(0, url.indexOf('&')) : url
    );

    const result = await triggerDownloads({
      urls: strippedUrls,
      overrideSettings: settings ?? undefined,
      videoChannelMap,
    });
    // ManualDownload shows a rejection's message and keeps its list, so only a
    // queued batch may resolve.
    if (!result?.ok) throw new Error(result?.message);

    downloadInitiatedRef.current = true;
    setTimeout(fetchRunningJobs, 1000);
    navigate('/downloads/activity');
  }, [triggerDownloads, fetchRunningJobs, downloadInitiatedRef, navigate]);

  return (
    <Grid item xs={12} md={12}>
      <div>
        <CardHeader
          title={<span className="text-2xl">Downloads</span>}
          align='center'
          className="px-0 pt-0"
          style={{ marginBottom: '-16px' }}
        />
        <ErrorBoundary
          fallbackMessage="An error occurred in the download manager. Please refresh the page and try again."
        >
          <ManualDownload
            onStartDownload={handleManualDownload}
            token={token}
            defaultResolution={defaultResolution}
            defaultProtect={config.protectManualDownloads}
          />
          <Typography variant="body2" color="text.secondary" className="mb-4">
            Tip: queue videos right from YouTube with the "Send to Youtarr" browser bookmarklet or a phone
            shortcut.{' '}
            <Link className="underline font-medium" to={API_KEYS_SETTINGS_PATH}>
              Set up the bookmarklet
            </Link>
          </Typography>
        </ErrorBoundary>
      </div>
    </Grid>
  );
};

export default DownloadNew;
