# Generate original fictional voice clips with the locally installed Windows speech voice.
$ErrorActionPreference = 'Stop'
Add-Type -AssemblyName System.Speech
$format = [System.Speech.AudioFormat.SpeechAudioFormatInfo]::new(8000, [System.Speech.AudioFormat.AudioBitsPerSample]::Eight, [System.Speech.AudioFormat.AudioChannel]::Mono)
$folder = Join-Path (Split-Path -Parent $PSScriptRoot) 'static\showcase'
$samples = @(
    @{Name='voice-diversification.wav'; Text='Client: What is diversification? Advisor: Diversification spreads investments across different assets.'; Rate=0},
    @{Name='voice-risk.wav'; Text='Client: What is portfolio risk? Advisor: Risk depends on asset exposure, concentration, debt and cash.'; Rate=-1},
    @{Name='voice-goals.wav'; Text='Client: How can I track my savings goal? Advisor: Compare the amount saved with the target.'; Rate=1}
)
foreach ($sample in $samples) {
    $speech = New-Object System.Speech.Synthesis.SpeechSynthesizer
    try {
        $speech.SelectVoice('Microsoft Zira Desktop')
        $speech.Rate = $sample.Rate
        $speech.SetOutputToWaveFile((Join-Path $folder $sample.Name), $format)
        $speech.Speak($sample.Text)
    } finally { $speech.Dispose() }
}
