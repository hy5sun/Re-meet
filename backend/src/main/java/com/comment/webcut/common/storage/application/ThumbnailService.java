package com.comment.webcut.common.storage.application;

import java.awt.Color;
import java.awt.Graphics2D;
import java.awt.RenderingHints;
import java.awt.image.BufferedImage;
import java.io.ByteArrayInputStream;
import java.io.ByteArrayOutputStream;
import java.io.IOException;
import java.util.Iterator;
import javax.imageio.IIOImage;
import javax.imageio.ImageIO;
import javax.imageio.ImageWriteParam;
import javax.imageio.ImageWriter;
import javax.imageio.stream.ImageOutputStream;

import org.springframework.stereotype.Service;
import org.springframework.web.multipart.MultipartFile;

@Service
public class ThumbnailService {

	public byte[] generateThumbnail(MultipartFile file, int maxWidth, float jpegQuality) throws IOException {
		return generateThumbnail(file.getBytes(), maxWidth, jpegQuality);
	}

	public byte[] generateThumbnail(byte[] imageBytes, int maxWidth, float jpegQuality) throws IOException {
		BufferedImage original = ImageIO.read(new ByteArrayInputStream(imageBytes));
		if (original == null) {
			return null;
		}

		int originalWidth = original.getWidth();
		int originalHeight = original.getHeight();

		int targetWidth;
		int targetHeight;

		if (originalWidth <= maxWidth) {
			targetWidth = originalWidth;
			targetHeight = originalHeight;
		} else {
			double scale = (double)maxWidth / originalWidth;
			targetWidth = maxWidth;
			targetHeight = (int)(originalHeight * scale);
		}

		BufferedImage resized = new BufferedImage(targetWidth, targetHeight, BufferedImage.TYPE_INT_RGB);
		Graphics2D g2d = resized.createGraphics();
		g2d.setRenderingHint(RenderingHints.KEY_INTERPOLATION, RenderingHints.VALUE_INTERPOLATION_BILINEAR);
		g2d.setRenderingHint(RenderingHints.KEY_RENDERING, RenderingHints.VALUE_RENDER_QUALITY);
		g2d.setColor(Color.WHITE);
		g2d.fillRect(0, 0, targetWidth, targetHeight);
		g2d.drawImage(original, 0, 0, targetWidth, targetHeight, null);
		g2d.dispose();

		return encodeProgressiveJpeg(resized, jpegQuality);
	}

	private byte[] encodeProgressiveJpeg(BufferedImage image, float quality) throws IOException {
		Iterator<ImageWriter> writers = ImageIO.getImageWritersByFormatName("jpeg");
		if (!writers.hasNext()) {
			throw new IOException("No JPEG ImageWriter found");
		}

		ImageWriter writer = writers.next();
		try {
			ImageWriteParam param = writer.getDefaultWriteParam();
			param.setCompressionMode(ImageWriteParam.MODE_EXPLICIT);
			param.setCompressionQuality(quality);
			param.setProgressiveMode(ImageWriteParam.MODE_DEFAULT);

			ByteArrayOutputStream baos = new ByteArrayOutputStream();
			try (ImageOutputStream ios = ImageIO.createImageOutputStream(baos)) {
				writer.setOutput(ios);
				writer.write(null, new IIOImage(image, null, null), param);
			}
			return baos.toByteArray();
		} finally {
			writer.dispose();
		}
	}
}
