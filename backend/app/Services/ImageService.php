<?php

namespace App\Services;

use Illuminate\Http\UploadedFile;
use Illuminate\Support\Str;
use Symfony\Component\Process\Process;

class ImageService
{
    /**
     * Store an uploaded image under public/uploads and produce a thumbnail.
     *
     * @return array{path: string, thumbnail: string}
     */
    public function store(UploadedFile $file, string $directory = 'products'): array
    {
        $base = Str::slug(pathinfo($file->getClientOriginalName(), PATHINFO_FILENAME)) ?: 'image';
        $name = $base.'-'.Str::random(8);
        $relativeDir = 'uploads/'.$directory;
        $targetDir = public_path($relativeDir);

        if (! is_dir($targetDir)) {
            mkdir($targetDir, 0755, true);
        }

        $extension = strtolower($file->getClientOriginalExtension() ?: 'jpg');
        $extension = in_array($extension, ['jpg', 'jpeg', 'png', 'webp'], true) ? $extension : 'jpg';
        $filename = $name.'.'.$extension;
        $file->move($targetDir, $filename);

        $absolute = $targetDir.DIRECTORY_SEPARATOR.$filename;
        $thumbnail = $name.'-thumb.'.$extension;

        $this->resize($absolute, $targetDir.DIRECTORY_SEPARATOR.$thumbnail, 400);
        $this->resize($absolute, $absolute, 1200);

        return [
            'path' => $relativeDir.'/'.$filename,
            'thumbnail' => $relativeDir.'/'.$thumbnail,
        ];
    }

    public function delete(?string $path): void
    {
        if ($path === null || $path === '') {
            return;
        }

        $absolute = public_path($path);

        if (is_file($absolute)) {
            @unlink($absolute);
        }
    }

    private function resize(string $source, string $destination, int $max): void
    {
        $binary = $this->binary();

        if ($binary === null) {
            return;
        }

        try {
            $process = new Process([$binary, $source, '-resize', $max.'x'.$max.'>', '-strip', '-quality', '82', $destination]);
            $process->setTimeout(20);
            $process->run();
        } catch (\Throwable) {
            // Keep the original image when optimisation is unavailable.
        }
    }

    private function binary(): ?string
    {
        foreach (['/usr/bin/convert', '/usr/local/bin/convert', '/usr/bin/magick'] as $candidate) {
            if (is_executable($candidate)) {
                return $candidate;
            }
        }

        return null;
    }
}
