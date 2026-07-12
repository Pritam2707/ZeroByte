import type { JSX } from "react/jsx-runtime";
import Greeting from "../components/Greeting";
import { DocumentArrowDownIcon, MusicalNoteIcon, PhotoIcon, ScissorsIcon, SpeakerWaveIcon, VideoCameraIcon } from "@heroicons/react/24/outline";
import { Link } from "react-router";

interface CardPropsOne {
    largeText: string;
    smallText: string;
}

const CardTypeOne = ({ largeText, smallText }: CardPropsOne): JSX.Element => {
    return (
        <div className="flex flex-1 flex-col p-4 rounded-xl bg-bg-elevated outline-1 outline-border">
            <span className="text-md md:text-3xl  font-bold text-text-hi font-display">{largeText}</span>
            <span className="text-sm text-text-mid font-body">{smallText}</span>
        </div>
    );
};

interface CardPropsTwo {
    largeText: string;
    smallText: string;
    icon: React.ComponentType<{ className?: string }>;
    iconClassName?: string
}

const CardTypeTwo = ({ largeText, smallText, icon: Icon, iconClassName }: CardPropsTwo): JSX.Element => {
    return (
        <Link className="flex flex-1 items-center justify-between p-4 rounded-xl bg-bg-elevated outline-1 outline-border gap-4"
        to={largeText.replace(/\s+/g, "").toLocaleLowerCase()}
        >
            <div className="flex flex-col">
                <div className="p-2 rounded-lg bg-bg-surface border border-border-soft mb-2 w-fit">
                    <Icon className={"w-6 h-6 " + iconClassName} />
                </div>
                <span className="text-md font-bold text-text-hi font-display">{largeText}</span>
                <span className="text-sm text-text-mid font-body mt-1">{smallText}</span>
            </div>


        </Link>
    );
};

export default function HomeScreen(): JSX.Element {

    return (
        <div className="w-full h-full overflow-y-scroll bg-bg-surface  p-6">

            <nav className="text-text-mid text-md flex flex-col my-4 ">
                <span className="text-primary text-xs">HOME</span>
                <Greeting />
            </nav>

            <div className="flex w-full flex-grow gap-4 my-8">
                <CardTypeOne largeText="184" smallText="files processed" />
                <CardTypeOne largeText="2.1 GB" smallText="space saved" />
                <CardTypeOne largeText="52%" smallText="avg. reduction" />
            </div>
            <div className="text-text-mid text-md flex flex-col my-4 ">
                <span className="text-primary">TOOLS</span>
            </div>

            <div className="grid grid-cols-2 md:grid-cols-3 lg:grid-cols-3  w-full gap-4 my-8">
                <CardTypeTwo
                    largeText="Video Transcoder"
                    smallText="Re-encode and shrink video files"
                    icon={VideoCameraIcon}
                    iconClassName="text-primary"
                />
                <CardTypeTwo
                    largeText="Video Cutter"
                    smallText="Trim clips without re-encoding"
                    icon={ScissorsIcon}
                    iconClassName="text-violet"
                />
                <CardTypeTwo
                    largeText="Video to MP3"
                    smallText="Extract audio from any video track"
                    icon={MusicalNoteIcon}
                    iconClassName="text-teal"
                />
                <CardTypeTwo
                    largeText="MP3 Cutter"
                    smallText="Trim and fade audio tracks smoothly"
                    icon={SpeakerWaveIcon}
                    iconClassName="text-amber"
                />
                <CardTypeTwo
                    largeText="Image Compressor"
                    smallText="Batch shrink JPG, PNG, and WebP assets"
                    icon={PhotoIcon}
                    iconClassName="text-text-hi"
                />
                <CardTypeTwo
                    largeText="PDF Optimizer"
                    smallText="Compress structural documents and scans"
                    icon={DocumentArrowDownIcon}
                    iconClassName="text-violet"
                />
            </div>
             <div className="text-text-mid text-md flex flex-col my-4 ">
                <span className="text-primary">RECENT ACTIVITY</span>
            </div>
        </div>
        
    );

}