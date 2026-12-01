import {memo} from 'react';
import {Box, CircularProgress, Typography} from '@mui/material';

const CircularProgressWithLabel = memo(({label, value, maxValue, color}) => {
    const safeValue = Number.isFinite(value) ? value : 0;
    const safeMax = Number.isFinite(maxValue) && maxValue > 0 ? maxValue : 0;
    const hasData = safeMax > 0;
    const percent = hasData ? Math.round((safeValue / safeMax) * 100) : 0;

    return (
        <Box
            sx={{
                display: 'flex',
                flexDirection: 'column',
                justifyContent: 'start',
                alignItems: 'center',
            }}
        >
            <Box
                sx={{
                    position: 'relative',
                    display: 'inline-flex'
                }}
            >
                <CircularProgress
                    variant="determinate"
                    value={hasData ? percent : 0}
                    size={48}
                    thickness={4}
                    color={color}
                />
                <Box
                    sx={{
                        top: 0,
                        left: 0,
                        bottom: 0,
                        right: 0,
                        position: 'absolute',
                        display: 'flex',
                        alignItems: 'center',
                        justifyContent: 'center',
                    }}
                >
                    <Typography variant="caption" component="div" color="black">
                        {hasData ? `${percent}%` : '—'}
                    </Typography>
                </Box>
            </Box>
            <Box
                sx={{
                    display: 'flex',
                    flexDirection: 'column',
                    justifyContent: 'center',
                    alignItems: 'center',
                    pt: 1,
                }}
            >
                <Typography
                    variant="caption"
                    color="black"
                    align="center"
                >
                    {label}
                </Typography>
                <Typography variant="caption" color="black" align="center">
                    {safeValue}/{safeMax}
                </Typography>
            </Box>
        </Box>
    );
});

CircularProgressWithLabel.displayName = 'CircularProgressWithLabel';

export {CircularProgressWithLabel};
