// webcam doc: https://www.npmjs.com/package/react-webcam
// mediapipe doc: https://codepen.io/mediapipe-preview/pen/gOKBGPN



//import apiClient from "../cfg/api";
//import { useEffect, useState } from "react";
import React from "react";
import Webcam from "react-webcam";


const VideoConstraints = {
    height: 600,
    width: 600,
    facingMode: "user"
}

function saveScreenshot() {

}

export function WebCam() {

    const webcamRef = React.useRef(null);
    const capture = React.useCallback(
        () => {
            const imageSrc = webcamRef.current.getScreenshot();
        },
        [webcamRef]
    );
    return (
        <>
            <Webcam
                audio={false}
                height={600}
                ref={webcamRef}
                screenshotFormat="image/jpeg"
                width={600}
                videoConstraints={VideoConstraints}
            />
            <button onClick={saveScreenshot}>Capture photo</button>
        </>
    );
};



